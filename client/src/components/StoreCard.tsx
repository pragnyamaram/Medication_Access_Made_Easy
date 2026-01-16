import { MapPin, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

interface StoreCardProps {
  id: number;
  name: string;
  address: string;
  city: string;
  distance?: number;
}

export function StoreCard({ id, name, address, city, distance }: StoreCardProps) {
  return (
    <div className="group relative bg-card rounded-2xl border border-border/50 p-5 shadow-sm hover:shadow-md hover:border-primary/20 transition-all duration-300">
      <div className="flex justify-between items-start">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <div className="bg-primary/10 text-primary p-1.5 rounded-md">
              <MapPin className="w-4 h-4" />
            </div>
            {distance !== undefined && (
              <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                {distance.toFixed(1)} km
              </span>
            )}
          </div>
          <h3 className="text-lg font-bold text-foreground mb-1 group-hover:text-primary transition-colors">
            {name}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-1">
            {address}, {city}
          </p>
        </div>
      </div>
      
      <div className="mt-4 flex items-center justify-end">
        <Link href={`/stores/${id}`}>
          <Button variant="ghost" size="sm" className="gap-1 text-primary hover:bg-primary/10 hover:text-primary">
            View Inventory <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </div>
    </div>
  );
}
