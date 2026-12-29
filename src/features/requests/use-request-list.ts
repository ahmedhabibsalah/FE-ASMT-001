import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type {
  RequestListQuery,
  RequestListResponse,
} from "@/domain/request-list";
import { toRequestListParams } from "@/domain/request-list-params";
import { apiFetch } from "@/lib/api-client";

export function useRequestList(query: RequestListQuery) {
  return useQuery({
    queryKey: ["requests", "list", query],
    queryFn: ({ signal }) =>
      apiFetch<RequestListResponse>(`/requests?${toRequestListParams(query)}`, {
        signal,
      }),
    // Keeps the current rows on screen while the next page or filter loads.
    placeholderData: keepPreviousData,
  });
}
