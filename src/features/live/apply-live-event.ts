import type { QueryClient, QueryKey } from "@tanstack/react-query";
import {
  applyChanges,
  type LiveEvent,
  type ProviderUpdatedEvent,
  type RequestUpdatedEvent,
} from "@/domain/live-event";
import type { ProviderListResponse } from "@/domain/provider-list";
import type { RequestListResponse, RequestView } from "@/domain/request-list";
import { PROVIDERS_KEY } from "@/features/providers/use-providers";
import { requestDetailsKey } from "@/features/requests/use-request-details";

const REQUEST_LISTS_KEY = ["requests", "list"] as const;

/** Updates the one matching item and leaves every other object as it is. */
function updateItem<T extends { id: string; version: number }>(
  items: T[],
  event: { entityId: string; version: number; changes: Partial<T> },
): T[] {
  return items.map((item) =>
    item.id === event.entityId ? applyChanges(item, event) : item,
  );
}

/**
 * A response already on its way may have been read before this event happened,
 * and would replace it with older data. Cancelling first avoids that, because
 * invalidating alone does not restart a query's very first load.
 */
function refetch(client: QueryClient, queryKey: QueryKey) {
  void client.cancelQueries({ queryKey });
  void client.invalidateQueries({ queryKey });
}

function refetchIfLoading(client: QueryClient, queryKey: QueryKey) {
  if (client.isFetching({ queryKey }) > 0) refetch(client, queryKey);
}

function applyRequestEvent(client: QueryClient, event: RequestUpdatedEvent) {
  const detailsKey = requestDetailsKey(event.entityId);
  client.setQueryData<RequestView>(
    detailsKey,
    (request) => request && applyChanges(request, event),
  );
  refetchIfLoading(client, detailsKey);

  client.setQueriesData<RequestListResponse>(
    { queryKey: REQUEST_LISTS_KEY },
    (list) => list && { ...list, items: updateItem(list.items, event) },
  );
  // The change can also affect counts, order and which rows match the filters.
  // Only the API can work those out.
  refetch(client, REQUEST_LISTS_KEY);
}

function applyProviderEvent(client: QueryClient, event: ProviderUpdatedEvent) {
  client.setQueryData<ProviderListResponse>(
    PROVIDERS_KEY,
    (list) => list && { ...list, items: updateItem(list.items, event) },
  );
  refetchIfLoading(client, PROVIDERS_KEY);
}

/** Replaces everything with the API's current state, after any gap in the stream. */
export function resynchronize(client: QueryClient): void {
  refetch(client, ["requests"]);
  refetch(client, PROVIDERS_KEY);
}

export function applyLiveEvent(client: QueryClient, event: LiveEvent): void {
  switch (event.type) {
    case "request.updated":
      return applyRequestEvent(client, event);
    case "provider.updated":
      return applyProviderEvent(client, event);
  }
}
