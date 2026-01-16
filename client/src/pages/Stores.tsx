import { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { useStores } from "@/hooks/use-stores";
import { StoreCard } from "@/components/StoreCard";
import { Input } from "@/components/ui/input";
import { Search, Loader2 } from "lucide-react";

export default function Stores() {
  const [searchTerm, setSearchTerm] = useState("");
  const { data: stores, isLoading } = useStores({ search: searchTerm });

  return (
    <div className="min-h-screen bg-muted/30 flex flex-col">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-slate-900">Partner Pharmacies</h1>
            <p className="text-muted-foreground mt-1">Browse our network of trusted medical stores.</p>
          </div>
          
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input 
              placeholder="Search stores..." 
              className="pl-10 bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {stores?.map((store: any) => (
              <StoreCard
                key={store.id}
                id={store.id}
                name={store.name}
                address={store.state} // Using state as proxy for address in this dataset
                city={store.city}
                distance={undefined} // Calculate if user coords available
              />
            ))}
            
            {stores?.length === 0 && (
              <div className="col-span-full text-center py-12">
                <p className="text-muted-foreground">No stores found matching your search.</p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
