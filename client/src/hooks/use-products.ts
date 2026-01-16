import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";

interface SearchParams {
  query?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
}

export function useProductSearch(params: SearchParams) {
  return useQuery({
    queryKey: [api.products.search.path, params],
    queryFn: async () => {
      // Filter out undefined values
      const queryParams: Record<string, string> = {};
      if (params.query) queryParams.query = params.query;
      if (params.city) queryParams.city = params.city;
      if (params.latitude) queryParams.latitude = params.latitude.toString();
      if (params.longitude) queryParams.longitude = params.longitude.toString();

      const queryString = new URLSearchParams(queryParams).toString();
      const url = `${api.products.search.path}?${queryString}`;
      
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to search products");
      return await res.json();
    },
    enabled: !!params.query || !!params.city, // Only search if we have a query or city
  });
}
