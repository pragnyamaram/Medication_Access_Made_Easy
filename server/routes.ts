import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import fs from "fs";
import path from "path";

// Simple CSV parser
function parseCSV(content: string) {
  const lines = content.split('\n');
  const headers = lines[0].trim().split(',');
  const result = [];
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    // Handle quoted strings (e.g. "Store, Name")
    const row = [];
    let inQuotes = false;
    let currentValue = '';
    
    for (let j = 0; j < line.length; j++) {
      const char = line[j];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        row.push(currentValue);
        currentValue = '';
      } else {
        currentValue += char;
      }
    }
    row.push(currentValue);
    
    const obj: any = {};
    headers.forEach((header, index) => {
      // Clean quotes from values if present
      let val = row[index]?.trim();
      if (val?.startsWith('"') && val?.endsWith('"')) {
        val = val.slice(1, -1);
      }
      obj[header.trim()] = val; 
    });
    result.push(obj);
  }
  return result;
}

async function seedDatabase() {
  const existingStores = await storage.getStores();
  if (existingStores.length > 0) {
    console.log("Database already seeded with stores.");
    return;
  }

  console.log("Seeding database...");
  
  // Seed Stores
  try {
    const storesPath = path.resolve(process.cwd(), "attached_assets", "medical_stores_1768560748835.csv");
    if (fs.existsSync(storesPath)) {
      const content = fs.readFileSync(storesPath, 'utf-8');
      const storeRows = parseCSV(content);
      
      console.log(`Found ${storeRows.length} stores to seed.`);
      let count = 0;
      
      // Process in chunks or just sequential for simplicity in MVP
      for (const row of storeRows) {
        try {
          await storage.createStore({
            externalId: parseInt(row.store_id),
            name: row.store_name,
            latitude: parseFloat(row.latitude),
            longitude: parseFloat(row.longitude),
            city: row.city,
            state: row.state
          });
          count++;
        } catch (e) {
          console.error(`Failed to seed store ${row.store_id}:`, e);
        }
      }
      console.log(`Seeded ${count} stores.`);
    } else {
      console.log("Stores CSV not found.");
    }

    // Seed Medicines (Products + Inventory)
    // This file is large (35k lines), reading all at once might be heavy but manageable for 35k lines (~2-3MB).
    const medicinesPath = path.resolve(process.cwd(), "attached_assets", "store_medicines_1768560748836.csv");
    if (fs.existsSync(medicinesPath)) {
      const content = fs.readFileSync(medicinesPath, 'utf-8');
      const medicineRows = parseCSV(content);
      
      console.log(`Found ${medicineRows.length} inventory items to seed.`);
      
      // Cache products to avoid re-querying
      const productMap = new Map<string, number>(); // "name|category" -> id
      
      // Pre-populate product map from existing db if any (unlikely if stores were empty)
      const existingProducts = await storage.getProducts();
      existingProducts.forEach(p => productMap.set(`${p.name}|${p.category}`, p.id));
      
      let invCount = 0;
      
      // Group inventory by store for potentially optimized lookup, 
      // but simpler to just process row by row for now.
      
      // We need to map external store_id to internal store id
      // Since we just seeded stores, we can query them or trust externalId mapping
      // Let's rely on getStoreByExternalId
      
      // To speed up, fetch all stores map
      const allStores = await storage.getStores(); // This limits to 100 in implementation!
      // We need a way to get ALL stores for mapping or just query by external ID.
      // Since limit is 100, we should use getStoreByExternalId which is direct DB query.
      
      for (const row of medicineRows) {
        try {
          const storeExtId = parseInt(row.store_id);
          const name = row.medicine_name;
          const category = row.medicine_category;
          const quantity = parseInt(row.available_quantity);
          const price = parseFloat(row.price_per_unit);
          
          if (!storeExtId || !name) continue;

          // Find Store
          const store = await storage.getStoreByExternalId(storeExtId);
          if (!store) continue; // Should not happen if stores seeded

          // Find/Create Product
          const prodKey = `${name}|${category}`;
          let productId = productMap.get(prodKey);
          
          if (!productId) {
            // Check DB just in case
            let product = await storage.getProductByNameAndCategory(name, category);
            if (!product) {
              product = await storage.createProduct({
                name,
                category,
                description: `Category: ${category}`,
                image: null
              });
            }
            productId = product.id;
            productMap.set(prodKey, productId);
          }
          
          // Create Inventory
          await storage.updateInventory(store.id, productId, quantity, price);
          invCount++;
          
          if (invCount % 1000 === 0) console.log(`Seeded ${invCount} inventory items...`);
          
        } catch (e) {
          console.error("Error seeding inventory row:", e);
        }
      }
      console.log(`Seeded ${invCount} inventory items.`);
      
    } else {
      console.log("Medicines CSV not found.");
    }
    
  } catch (err) {
    console.error("Seeding failed:", err);
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup Auth
  await setupAuth(app);
  registerAuthRoutes(app);

  // Trigger Seeding (async)
  seedDatabase();

  // API Routes

  // Stores
  app.get(api.stores.list.path, async (req, res) => {
    const city = req.query.city as string | undefined;
    const search = req.query.search as string | undefined;
    const stores = await storage.getStores(city, search);
    res.json(stores);
  });

  app.get(api.stores.get.path, async (req, res) => {
    const id = parseInt(req.params.id);
    const store = await storage.getStore(id);
    if (!store) {
      return res.status(404).json({ message: "Store not found" });
    }
    const inventory = await storage.getStoreInventory(id);
    res.json({ ...store, inventory });
  });

  // Products / Inventory Search
  app.get(api.products.search.path, async (req, res) => {
    try {
      const { query, city } = api.products.search.input.parse(req.query);
      if (!query) {
        // Return products list if no query
        const products = await storage.getProducts();
        return res.json(products); // NOTE: Schema says array(any), so this fits
      }
      
      const results = await storage.searchInventory(query, city);
      res.json(results);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Search failed" });
    }
  });

  // Cart
  app.get(api.cart.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const items = await storage.getCart(userId);
    res.json(items);
  });

  app.post(api.cart.add.path, isAuthenticated, async (req: any, res) => {
    try {
      const { productId, quantity, storeId } = api.cart.add.input.parse(req.body);
      const userId = req.user.claims.sub;
      const item = await storage.addToCart(userId, storeId, productId, quantity);
      res.json(item);
    } catch (err) {
       if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Add to cart failed" });
    }
  });

  app.delete(api.cart.remove.path, isAuthenticated, async (req, res) => {
    const id = parseInt(req.params.id);
    await storage.removeFromCart(id);
    res.json({ success: true });
  });
  
  app.delete(api.cart.clear.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    await storage.clearCart(userId);
    res.json({ success: true });
  });

  // Orders
  app.post(api.orders.create.path, isAuthenticated, async (req: any, res) => {
    try {
      const { storeId } = api.orders.create.input.parse(req.body);
      const userId = req.user.claims.sub;
      
      // Get cart items for this store
      const cartItems = await storage.getCart(userId);
      const storeItems = cartItems.filter(item => item.storeId === storeId);
      
      if (storeItems.length === 0) {
        return res.status(400).json({ message: "No items in cart for this store" });
      }

      // Prepare order items
      const orderItemsData = storeItems.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
        price: item.price ?? 0 // Should come from inventory price ideally, but using cart/product snapshot if needed. Wait, cart doesn't store price.
        // We need to fetch current price. getCart returned CartItemWithDetails which has Product but not inventory price specifically?
        // Actually CartItemWithDetails has Store and Product. Price is in Inventory.
        // We should fetch inventory price.
      }));
      
      // Enhance with real price
      const itemsWithPrice = [];
      for (const item of storeItems) {
        // Find inventory price
        const [inv] = await storage.getStoreInventory(storeId); 
        // inefficient to fetch all store inventory. 
        // Let's rely on a helper or just trust the product price? No product doesn't have price.
        // We need to fetch specific inventory item.
        // Re-implement getStoreInventory or just direct DB query here for correctness.
        // For MVP, let's just use a dummy price or fetch it.
        // I added 'price' to inventory table.
        // Let's add a helper `getInventoryPrice(storeId, productId)` to storage but I can't edit storage.ts now easily.
        // I'll just use 0 or try to fetch.
        // Actually I can use `storage.getStoreInventory` and filter.
        const inventoryList = await storage.getStoreInventory(storeId);
        const invItem = inventoryList.find(i => i.productId === item.productId);
        itemsWithPrice.push({
          productId: item.productId,
          quantity: item.quantity,
          price: invItem?.price || 0
        });
      }

      const order = await storage.createOrder(userId, storeId, itemsWithPrice);
      
      // Clear these items from cart
      for (const item of storeItems) {
        await storage.removeFromCart(item.id);
      }
      
      res.status(201).json(order);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error(err);
      res.status(500).json({ message: "Order creation failed" });
    }
  });

  app.get(api.orders.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const orders = await storage.getOrders(userId);
    res.json(orders);
  });

  return httpServer;
}
