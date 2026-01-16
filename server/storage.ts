import { users, type User, type UpsertUser, stores, products, inventory, orders, orderItems, cartItems, type Store, type Product, type Inventory, type Order, type OrderItem, type CartItem, type InventoryWithDetails, type OrderWithDetails, type CartItemWithDetails } from "@shared/schema";
import { db } from "./db";
import { eq, ilike, and, or, sql, desc } from "drizzle-orm";
import { authStorage, type IAuthStorage } from "./replit_integrations/auth"; // Import authStorage

export interface IStorage extends IAuthStorage {
  // Stores
  getStores(city?: string, search?: string): Promise<Store[]>;
  getStore(id: number): Promise<Store | undefined>;
  getStoreByExternalId(externalId: number): Promise<Store | undefined>;
  createStore(store: Omit<Store, "id">): Promise<Store>;

  // Products & Inventory
  getProducts(search?: string): Promise<Product[]>;
  getProductByNameAndCategory(name: string, category: string): Promise<Product | undefined>;
  createProduct(product: Omit<Product, "id">): Promise<Product>;
  
  searchInventory(query: string, city?: string): Promise<InventoryWithDetails[]>;
  getStoreInventory(storeId: number): Promise<InventoryWithDetails[]>;
  updateInventory(storeId: number, productId: number, quantity: number, price: number): Promise<Inventory>;
  
  // Cart
  getCart(userId: string): Promise<CartItemWithDetails[]>;
  addToCart(userId: string, storeId: number, productId: number, quantity: number): Promise<CartItem>;
  removeFromCart(id: number): Promise<void>;
  clearCart(userId: string): Promise<void>;

  // Orders
  createOrder(userId: string, storeId: number, items: { productId: number, quantity: number, price: number }[]): Promise<Order>;
  getOrders(userId: string): Promise<OrderWithDetails[]>;
  getOrder(id: number): Promise<OrderWithDetails | undefined>;
}

export class DatabaseStorage implements IStorage {
  // Auth methods delegated to authStorage
  async getUser(id: string): Promise<User | undefined> {
    return authStorage.getUser(id);
  }
  async upsertUser(user: UpsertUser): Promise<User> {
    return authStorage.upsertUser(user);
  }

  // Stores
  async getStores(city?: string, search?: string): Promise<Store[]> {
    let query = db.select().from(stores);
    const conditions = [];
    
    if (city) {
      conditions.push(ilike(stores.city, `%${city}%`));
    }
    if (search) {
      conditions.push(or(
        ilike(stores.name, `%${search}%`),
        ilike(stores.city, `%${search}%`)
      ));
    }

    if (conditions.length > 0) {
      return await query.where(and(...conditions));
    }
    
    return await query.limit(100); // Limit default list
  }

  async getStore(id: number): Promise<Store | undefined> {
    const [store] = await db.select().from(stores).where(eq(stores.id, id));
    return store;
  }

  async getStoreByExternalId(externalId: number): Promise<Store | undefined> {
    const [store] = await db.select().from(stores).where(eq(stores.externalId, externalId));
    return store;
  }

  async createStore(storeData: Omit<Store, "id">): Promise<Store> {
    const [store] = await db.insert(stores).values(storeData).returning();
    return store;
  }

  // Products
  async getProducts(search?: string): Promise<Product[]> {
    if (!search) return await db.select().from(products).limit(50);
    return await db.select().from(products).where(ilike(products.name, `%${search}%`)).limit(50);
  }

  async getProductByNameAndCategory(name: string, category: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(
      and(eq(products.name, name), eq(products.category, category))
    );
    return product;
  }

  async createProduct(productData: Omit<Product, "id">): Promise<Product> {
    const [product] = await db.insert(products).values(productData).returning();
    return product;
  }

  // Inventory
  async searchInventory(query: string, city?: string): Promise<InventoryWithDetails[]> {
    // Determine if query is finding alternatives. 
    // For MVP, we search for products matching name OR category.
    // If strict match, good. If not, category match acts as recommendation.

    const baseQuery = db.select({
      inventory: inventory,
      store: stores,
      product: products
    })
    .from(inventory)
    .innerJoin(stores, eq(inventory.storeId, stores.id))
    .innerJoin(products, eq(inventory.productId, products.id))
    .where(and(
      // Stock must be > 0
      sql`${inventory.quantity} > 0`,
      // City filter
      city ? ilike(stores.city, `%${city}%`) : undefined,
      // Search matches product name OR category
      or(
        ilike(products.name, `%${query}%`),
        ilike(products.category, `%${query}%`)
      )
    ));

    const results = await baseQuery.limit(50);
    
    return results.map(r => ({
      ...r.inventory,
      store: r.store,
      product: r.product
    }));
  }

  async getStoreInventory(storeId: number): Promise<InventoryWithDetails[]> {
    const results = await db.select({
      inventory: inventory,
      store: stores,
      product: products
    })
    .from(inventory)
    .innerJoin(stores, eq(inventory.storeId, stores.id))
    .innerJoin(products, eq(inventory.productId, products.id))
    .where(eq(inventory.storeId, storeId));

    return results.map(r => ({
      ...r.inventory,
      store: r.store,
      product: r.product
    }));
  }

  async updateInventory(storeId: number, productId: number, quantity: number, price: number): Promise<Inventory> {
    // Check if exists
    const [existing] = await db.select().from(inventory).where(
      and(eq(inventory.storeId, storeId), eq(inventory.productId, productId))
    );

    if (existing) {
      const [updated] = await db.update(inventory)
        .set({ quantity, price, updatedAt: new Date() })
        .where(eq(inventory.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(inventory)
        .values({ storeId, productId, quantity, price })
        .returning();
      return created;
    }
  }

  // Cart
  async getCart(userId: string): Promise<CartItemWithDetails[]> {
    const results = await db.select({
      cartItem: cartItems,
      product: products,
      store: stores
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .innerJoin(stores, eq(cartItems.storeId, stores.id))
    .where(eq(cartItems.userId, userId));

    return results.map(r => ({
      ...r.cartItem,
      product: r.product,
      store: r.store
    }));
  }

  async addToCart(userId: string, storeId: number, productId: number, quantity: number): Promise<CartItem> {
    // Check if item exists in cart
    const [existing] = await db.select().from(cartItems).where(
      and(
        eq(cartItems.userId, userId),
        eq(cartItems.storeId, storeId),
        eq(cartItems.productId, productId)
      )
    );

    if (existing) {
      const [updated] = await db.update(cartItems)
        .set({ quantity: existing.quantity + quantity })
        .where(eq(cartItems.id, existing.id))
        .returning();
      return updated;
    }

    const [created] = await db.insert(cartItems)
      .values({ userId, storeId, productId, quantity })
      .returning();
    return created;
  }

  async removeFromCart(id: number): Promise<void> {
    await db.delete(cartItems).where(eq(cartItems.id, id));
  }

  async clearCart(userId: string): Promise<void> {
    await db.delete(cartItems).where(eq(cartItems.userId, userId));
  }

  // Orders
  async createOrder(userId: string, storeId: number, items: { productId: number, quantity: number, price: number }[]): Promise<Order> {
    // Calculate total
    const totalAmount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Create Order
    const [order] = await db.insert(orders).values({
      userId,
      storeId,
      totalAmount,
      status: "confirmed" // Auto confirm for now
    }).returning();

    // Create Items
    for (const item of items) {
      await db.insert(orderItems).values({
        orderId: order.id,
        productId: item.productId,
        quantity: item.quantity,
        price: item.price
      });
      
      // Update inventory (decrement)
      const [inv] = await db.select().from(inventory).where(
        and(eq(inventory.storeId, storeId), eq(inventory.productId, item.productId))
      );
      if (inv) {
        await db.update(inventory)
          .set({ quantity: Math.max(0, inv.quantity - item.quantity) })
          .where(eq(inventory.id, inv.id));
      }
    }

    return order;
  }

  async getOrders(userId: string): Promise<OrderWithDetails[]> {
    const userOrders = await db.select().from(orders)
      .where(eq(orders.userId, userId))
      .orderBy(desc(orders.createdAt));

    const results: OrderWithDetails[] = [];
    
    for (const order of userOrders) {
      const store = await this.getStore(order.storeId);
      const items = await db.select({
        orderItem: orderItems,
        product: products
      })
      .from(orderItems)
      .innerJoin(products, eq(orderItems.productId, products.id))
      .where(eq(orderItems.orderId, order.id));
      
      if (store) {
        results.push({
          ...order,
          store,
          items: items.map(i => ({ ...i.orderItem, product: i.product }))
        });
      }
    }
    
    return results;
  }

  async getOrder(id: number): Promise<OrderWithDetails | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    if (!order) return undefined;

    const store = await this.getStore(order.storeId);
    if (!store) return undefined;

    const items = await db.select({
      orderItem: orderItems,
      product: products
    })
    .from(orderItems)
    .innerJoin(products, eq(orderItems.productId, products.id))
    .where(eq(orderItems.orderId, order.id));

    return {
      ...order,
      store,
      items: items.map(i => ({ ...i.orderItem, product: i.product }))
    };
  }
}

export const storage = new DatabaseStorage();
