import { useQuery } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";

export function useStores(filters?: { city?: string; search?: string }) {
  return useQuery({
    queryKey: [api.stores.list.path, filters],
    queryFn: async () => {
      const url = filters 
        ? `${api.stores.list.path}?${new URLSearchParams(filters as any).toString()}`
        : api.stores.list.path;
      
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch stores");
      return await res.json();
    },
  });
}

export function useStore(id: number) {
  return useQuery({
    queryKey: [api.stores.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.stores.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch store details");
      return await res.json();
    },
    enabled: !!id,
  });
}
