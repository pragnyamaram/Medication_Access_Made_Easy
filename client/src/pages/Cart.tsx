import { Navbar } from "@/components/Navbar";
import { useCart } from "@/hooks/use-cart";
import { useOrders } from "@/hooks/use-orders";
import { Button } from "@/components/ui/button";
import { Trash2, ShoppingBag, ArrowRight, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";

export default function Cart() {
  const { isAuthenticated } = useAuth();
  const { cartItems, isLoading, removeFromCart, clearCart } = useCart();
  const { createOrder, isCreating } = useOrders();

  if (!isAuthenticated) {
    window.location.href = "/api/login";
    return null;
  }

  // Group items by store for orders
  // Assuming cart can hold items from multiple stores, but for checkout simplicity per API contract
  // usually we want to split orders by store. For MVP, let's assume one store per order or handle first store.
  // The API contract `createOrder` takes `storeId`. This implies we checkout per store.
  
  // Group logic
  const itemsByStore = cartItems?.reduce((acc: any, item: any) => {
    const storeId = item.storeId;
    if (!acc[storeId]) {
      acc[storeId] = {
        storeName: item.store.name,
        storeId: storeId,
        items: []
      };
    }
    acc[storeId].items.push(item);
    return acc;
  }, {});

  const handleCheckout = (storeId: number) => {
    createOrder({ storeId });
  };

  return (
    <div className="min-h-screen bg-muted/30 flex flex-col">
      <Navbar />
      
      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <h1 className="text-3xl font-display font-bold mb-8">Shopping Cart</h1>

        {isLoading ? (
           <div className="flex justify-center py-20">
             <Loader2 className="w-10 h-10 text-primary animate-spin" />
           </div>
        ) : !cartItems || cartItems.length === 0 ? (
          <div className="text-center py-20 bg-card rounded-2xl shadow-sm border border-border">
            <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mx-auto mb-6">
              <ShoppingBag className="w-10 h-10 text-muted-foreground" />
            </div>
            <h2 className="text-xl font-bold mb-2">Your cart is empty</h2>
            <p className="text-muted-foreground mb-8">Looks like you haven't added any medicines yet.</p>
            <Link href="/">
              <Button size="lg">Start Searching</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {Object.values(itemsByStore).map((group: any) => (
              <div key={group.storeId} className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
                <div className="p-6 border-b border-border/50 bg-muted/30 flex justify-between items-center">
                  <h2 className="font-bold text-lg text-slate-800">
                    Pickup from: <span className="text-primary">{group.storeName}</span>
                  </h2>
                </div>
                
                <div className="divide-y divide-border/50">
                  {group.items.map((item: any) => (
                    <div key={item.id} className="p-6 flex items-center gap-4">
                      {/* Placeholder for product image if we had one */}
                      <div className="w-16 h-16 bg-blue-50 rounded-lg flex items-center justify-center shrink-0">
                        <ShoppingBag className="w-6 h-6 text-blue-300" />
                      </div>
                      
                      <div className="flex-1">
                        <h3 className="font-semibold text-foreground">{item.product.name}</h3>
                        <p className="text-sm text-muted-foreground">{item.product.category}</p>
                      </div>
                      
                      <div className="text-right mr-4">
                        <div className="font-bold">${item.product.price}</div>
                        <div className="text-xs text-muted-foreground">Qty: {item.quantity}</div>
                      </div>

                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => removeFromCart(item.id)}
                      >
                        <Trash2 className="w-5 h-5" />
                      </Button>
                    </div>
                  ))}
                </div>

                <div className="p-6 bg-muted/20 border-t border-border/50 flex flex-col sm:flex-row justify-between items-center gap-4">
                  <div className="text-right sm:text-left">
                    <span className="text-muted-foreground">Subtotal:</span>
                    <span className="ml-2 text-2xl font-bold text-primary">
                      ${group.items.reduce((sum: number, item: any) => sum + (item.product.price * item.quantity), 0).toFixed(2)}
                    </span>
                  </div>
                  
                  <Button 
                    size="lg" 
                    className="w-full sm:w-auto shadow-lg shadow-primary/20"
                    onClick={() => handleCheckout(group.storeId)}
                    disabled={isCreating}
                  >
                    {isCreating ? (
                      <>Processing <Loader2 className="ml-2 w-4 h-4 animate-spin" /></>
                    ) : (
                      <>Place Order for Pickup <ArrowRight className="ml-2 w-4 h-4" /></>
                    )}
                  </Button>
                </div>
              </div>
            ))}
            
            <div className="flex justify-center mt-8">
              <Button variant="outline" className="text-muted-foreground" onClick={() => clearCart()}>
                Clear Shopping Cart
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
