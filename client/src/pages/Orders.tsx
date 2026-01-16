import { Navbar } from "@/components/Navbar";
import { useOrders } from "@/hooks/use-orders";
import { Loader2, Package, CheckCircle, Clock } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { format } from "date-fns";

export default function Orders() {
  const { isAuthenticated } = useAuth();
  const { orders, isLoading } = useOrders();

  if (!isAuthenticated) {
    window.location.href = "/api/login";
    return null;
  }

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'confirmed': return 'text-green-600 bg-green-50 border-green-200';
      case 'pending': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'picked_up': return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch(status) {
      case 'confirmed': return <CheckCircle className="w-4 h-4 mr-1.5" />;
      case 'pending': return <Clock className="w-4 h-4 mr-1.5" />;
      default: return <Package className="w-4 h-4 mr-1.5" />;
    }
  };

  return (
    <div className="min-h-screen bg-muted/30 flex flex-col">
      <Navbar />
      
      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <h1 className="text-3xl font-display font-bold mb-8">My Orders</h1>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
          </div>
        ) : !orders || orders.length === 0 ? (
          <div className="text-center py-20 bg-card rounded-2xl shadow-sm border border-border">
            <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mx-auto mb-6">
              <Package className="w-10 h-10 text-muted-foreground" />
            </div>
            <h2 className="text-xl font-bold mb-2">No orders yet</h2>
            <p className="text-muted-foreground">Your order history will appear here.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order: any) => (
              <div key={order.id} className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden transition-all hover:shadow-md">
                <div className="p-6 border-b border-border/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <div className="text-sm text-muted-foreground mb-1">
                      Order #{order.id.toString().padStart(6, '0')} • {format(new Date(order.createdAt), 'MMM d, yyyy h:mm a')}
                    </div>
                    <h3 className="font-bold text-lg">{order.store.name}</h3>
                  </div>
                  
                  <div className={`px-3 py-1 rounded-full border text-sm font-medium flex items-center ${getStatusColor(order.status)}`}>
                    {getStatusIcon(order.status)}
                    <span className="capitalize">{order.status.replace('_', ' ')}</span>
                  </div>
                </div>

                <div className="p-6">
                  <div className="space-y-3">
                    {order.items.map((item: any) => (
                      <div key={item.id} className="flex justify-between items-center text-sm">
                        <div className="flex items-center gap-2">
                           <span className="font-medium text-foreground">{item.product.name}</span>
                           <span className="text-muted-foreground">x{item.quantity}</span>
                        </div>
                        <div className="font-medium">${(item.price * item.quantity).toFixed(2)}</div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-6 pt-4 border-t border-border/50 flex justify-between items-center">
                    <span className="font-medium text-muted-foreground">Total Paid</span>
                    <span className="text-xl font-bold text-primary">${order.totalAmount.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
