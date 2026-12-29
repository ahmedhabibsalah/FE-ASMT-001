import { useQuery } from "@tanstack/react-query";
import type { RequestView } from "@/domain/request-list";
import { apiFetch } from "@/lib/api-client";

export function requestDetailsKey(id: string) {
  return ["requests", "details", id] as const;
}

export function useRequestDetails(id: string) {
  return useQuery({
    queryKey: requestDetailsKey(id),
    queryFn: ({ signal }) =>
      apiFetch<RequestView>(`/requests/${encodeURIComponent(id)}`, { signal }),
  });
}
