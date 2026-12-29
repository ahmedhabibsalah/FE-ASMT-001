import { useQuery } from "@tanstack/react-query";
import type { ProviderListResponse } from "@/domain/provider-list";
import { apiFetch } from "@/lib/api-client";

export const PROVIDERS_KEY = ["providers"] as const;

export function useProviders() {
  return useQuery({
    queryKey: PROVIDERS_KEY,
    queryFn: ({ signal }) =>
      apiFetch<ProviderListResponse>("/providers", { signal }),
  });
}
