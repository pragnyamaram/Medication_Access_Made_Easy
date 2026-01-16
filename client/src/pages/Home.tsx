import { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { ProductCard } from "@/components/ProductCard";
import { useProductSearch } from "@/hooks/use-products";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, MapPin, Pill, Loader2 } from "lucide-react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
// Fix leaflet icon issue
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

export default function Home() {
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [searchParams, setSearchParams] = useState<{query?: string; city?: string}>({});

  const { data: results, isLoading, isError } = useProductSearch(searchParams);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query || location) {
      setSearchParams({ query, city: location });
    }
  };

  // Group results by unique products for "Alternatives" suggestion logic or simplified view
  // For now, just listing all inventory matches.

  return (
    <div className="min-h-screen bg-muted/30 flex flex-col font-sans">
      <Navbar />

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary via-primary/90 to-blue-900 text-white pb-20 pt-16 px-4 overflow-hidden">
        {/* Abstract shapes */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-secondary/20 rounded-full blur-3xl translate-y-1/2 -translate-x-1/4" />

        <div className="container mx-auto max-w-5xl relative z-10 text-center">
          <h1 className="text-4xl md:text-6xl font-display font-bold mb-6 animate-fade-in tracking-tight">
            Find Your Medication <span className="text-secondary">Instantly</span>
          </h1>
          <p className="text-lg md:text-xl text-blue-100 mb-10 max-w-2xl mx-auto animate-fade-in delay-100">
            Check real-time availability at pharmacies near you. 
            No more calling around—just search, find, and pick up.
          </p>

          <form onSubmit={handleSearch} className="bg-white p-2 rounded-2xl shadow-xl shadow-blue-900/20 max-w-3xl mx-auto flex flex-col md:flex-row gap-2 animate-fade-in delay-200">
            <div className="flex-1 relative">
              <Pill className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
              <Input 
                placeholder="Medicine name (e.g. Aspirin)" 
                className="pl-12 border-0 bg-transparent h-12 text-base text-slate-900 placeholder:text-slate-400 focus-visible:ring-0"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="w-px bg-slate-200 hidden md:block my-2" />
            <div className="flex-1 relative">
              <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
              <Input 
                placeholder="City or Zip Code" 
                className="pl-12 border-0 bg-transparent h-12 text-base text-slate-900 placeholder:text-slate-400 focus-visible:ring-0"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
            <Button size="lg" type="submit" className="h-12 px-8 rounded-xl bg-primary hover:bg-primary/90 font-semibold text-lg shadow-lg shadow-primary/20">
              Search
            </Button>
          </form>
        </div>
      </section>

      {/* Main Content Area */}
      <main className="container mx-auto px-4 -mt-10 relative z-20 pb-16 flex-1">
        
        {/* Initial Empty State */}
        {!searchParams.query && !searchParams.city && !isLoading && (
          <div className="bg-card rounded-3xl shadow-xl p-8 md:p-12 text-center border border-border/50">
            <div className="grid md:grid-cols-3 gap-8">
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center text-primary mb-4">
                  <Search className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold mb-2">Search</h3>
                <p className="text-muted-foreground">Enter the name of the medicine you need and your location.</p>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 bg-green-50 rounded-2xl flex items-center justify-center text-secondary mb-4">
                  <MapPin className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold mb-2">Locate</h3>
                <p className="text-muted-foreground">See which nearby pharmacies have it in stock right now.</p>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 bg-purple-50 rounded-2xl flex items-center justify-center text-purple-600 mb-4">
                  <ShoppingCart className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold mb-2">Reserve</h3>
                <p className="text-muted-foreground">Add to cart and reserve it for quick pickup.</p>
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="flex justify-center py-20">
            <Loader2 className="w-12 h-12 text-primary animate-spin" />
          </div>
        )}

        {/* Results */}
        {results && (
          <div className="grid lg:grid-cols-3 gap-8 animate-fade-in">
            {/* List View */}
            <div className="lg:col-span-2 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-slate-800">
                  {results.length} Results found
                </h2>
                {/* Could add filters here */}
              </div>

              {results.length === 0 ? (
                <div className="text-center py-12 bg-card rounded-2xl border border-dashed border-border">
                  <p className="text-lg text-muted-foreground">No medicines found matching your criteria.</p>
                  <Button variant="link" onClick={() => {setQuery(""); setLocation("")}}>Clear search</Button>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-6">
                  {results.map((item: any) => (
                    <ProductCard
                      key={item.id}
                      id={item.id}
                      productId={item.product.id}
                      productName={item.product.name}
                      category={item.product.category}
                      description={item.product.description}
                      price={item.price}
                      quantity={item.quantity}
                      storeName={item.store.name}
                      storeId={item.store.id}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Map View (Sticky on Desktop) */}
            <div className="hidden lg:block lg:col-span-1">
              <div className="sticky top-24 h-[calc(100vh-8rem)] bg-card rounded-2xl overflow-hidden border border-border/50 shadow-lg">
                <MapContainer center={[40.7128, -74.0060]} zoom={13} scrollWheelZoom={false}>
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  {results.map((item: any) => (
                    <Marker 
                      key={item.id} 
                      position={[item.store.latitude || 40.7128, item.store.longitude || -74.0060]}
                    >
                      <Popup>
                        <div className="font-bold">{item.store.name}</div>
                        <div>{item.product.name} - ${item.price}</div>
                      </Popup>
                    </Marker>
                  ))}
                </MapContainer>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
