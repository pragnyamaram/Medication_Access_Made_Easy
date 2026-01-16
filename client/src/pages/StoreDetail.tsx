import { useRoute } from "wouter";
import { Navbar } from "@/components/Navbar";
import { useStore } from "@/hooks/use-stores";
import { ProductCard } from "@/components/ProductCard";
import { Loader2, MapPin, Phone, Clock, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function StoreDetail() {
  const [, params] = useRoute("/stores/:id");
  const storeId = parseInt(params?.id || "0");
  const { data: store, isLoading } = useStore(storeId);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-muted/30 flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-12 h-12 text-primary animate-spin" />
        </div>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="min-h-screen bg-muted/30 flex flex-col">
        <Navbar />
        <div className="container mx-auto px-4 py-12 text-center">
          <h1 className="text-2xl font-bold text-slate-900">Store not found</h1>
          <Link href="/stores">
            <Button className="mt-4">Back to Stores</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30 flex flex-col font-sans">
      <Navbar />
      
      {/* Store Header */}
      <div className="bg-white border-b border-border">
        <div className="container mx-auto px-4 py-8">
          <Link href="/stores" className="inline-flex items-center text-sm text-muted-foreground hover:text-primary mb-6 transition-colors">
            <ArrowLeft className="w-4 h-4 mr-1" /> Back to Stores
          </Link>
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h1 className="text-4xl font-display font-bold text-slate-900 mb-2">{store.name}</h1>
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-primary" />
                  <span>{store.city}, {store.state}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Phone className="w-4 h-4 text-primary" />
                  <span>(555) 123-4567</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-primary" />
                  <span>Open 9:00 AM - 9:00 PM</span>
                </div>
              </div>
            </div>
            
            <Button size="lg" className="shrink-0 bg-secondary hover:bg-secondary/90 text-white shadow-lg shadow-secondary/20">
              Get Directions
            </Button>
          </div>
        </div>
      </div>

      {/* Inventory */}
      <main className="container mx-auto px-4 py-12">
        <h2 className="text-2xl font-bold mb-6">Available Products</h2>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {store.inventory && store.inventory.length > 0 ? (
            store.inventory.map((item: any) => (
              <ProductCard
                key={item.id}
                id={item.id}
                productId={item.product.id}
                productName={item.product.name}
                category={item.product.category}
                description={item.product.description}
                price={item.price}
                quantity={item.quantity}
                storeName={store.name}
                storeId={store.id}
              />
            ))
          ) : (
            <div className="col-span-full py-12 text-center bg-card rounded-xl border border-dashed">
              <p className="text-muted-foreground">No inventory information available for this store.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
