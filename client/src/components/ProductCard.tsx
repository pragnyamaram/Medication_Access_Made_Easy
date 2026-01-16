import { Pill, ShoppingCart, Info, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/use-cart";
import { useAuth } from "@/hooks/use-auth";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface ProductCardProps {
  id: number; // Inventory ID
  productId: number;
  productName: string;
  category: string;
  description?: string;
  price: number;
  quantity: number;
  storeName: string;
  storeId: number;
  compact?: boolean;
}

export function ProductCard({
  id,
  productId,
  productName,
  category,
  description,
  price,
  quantity,
  storeName,
  storeId,
  compact = false
}: ProductCardProps) {
  const { addToCart, isAdding } = useCart();
  const { isAuthenticated } = useAuth();

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      window.location.href = "/api/login";
      return;
    }
    addToCart({ productId, storeId, quantity: 1 });
  };

  const isLowStock = quantity > 0 && quantity < 5;
  const isOutOfStock = quantity === 0;

  if (compact) {
    return (
      <div className="flex items-center justify-between p-4 bg-white border border-border/40 rounded-xl hover:border-primary/30 transition-colors">
        <div className="flex items-start gap-3">
          <div className="bg-blue-50 text-blue-600 p-2 rounded-lg">
            <Pill className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-semibold text-sm">{productName}</h4>
            <p className="text-xs text-muted-foreground">{category}</p>
          </div>
        </div>
        <div className="text-right">
          <div className="font-bold text-primary">${price.toFixed(2)}</div>
          <Button 
            size="sm" 
            variant="outline" 
            className="h-7 text-xs mt-1"
            disabled={isOutOfStock || isAdding}
            onClick={handleAddToCart}
          >
            {isOutOfStock ? "Out" : "Add"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-2xl border border-border/50 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden flex flex-col h-full">
      <div className="p-5 flex-1">
        <div className="flex justify-between items-start mb-3">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
            {category}
          </span>
          {isLowStock && (
            <Tooltip>
              <TooltipTrigger>
                <span className="w-2 h-2 rounded-full bg-orange-500 block animate-pulse" />
              </TooltipTrigger>
              <TooltipContent>Low Stock: Only {quantity} left</TooltipContent>
            </Tooltip>
          )}
        </div>

        <h3 className="font-display font-bold text-lg mb-1">{productName}</h3>
        
        <div className="flex items-center gap-1 text-sm text-muted-foreground mb-3">
          <MapPin className="w-3 h-3" />
          <span className="line-clamp-1">{storeName}</span>
        </div>

        {description && (
          <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
            {description}
          </p>
        )}
      </div>

      <div className="p-4 bg-muted/30 border-t border-border/50 flex items-center justify-between">
        <div className="flex flex-col">
          <span className="text-xs text-muted-foreground">Price</span>
          <span className="font-bold text-lg text-primary">${price.toFixed(2)}</span>
        </div>

        <Button 
          onClick={handleAddToCart} 
          disabled={isOutOfStock || isAdding}
          className={`
            shadow-lg shadow-primary/20 
            ${isOutOfStock ? "opacity-50" : "hover:-translate-y-0.5"}
          `}
        >
          {isOutOfStock ? (
            "Out of Stock"
          ) : (
            <>
              <ShoppingCart className="w-4 h-4 mr-2" />
              {isAdding ? "Adding..." : "Add to Cart"}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
