import { QueryObserver } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LiveEvent } from "@/domain/live-event";
import type { ProviderListResponse } from "@/domain/provider-list";
import {
  DEFAULT_LIST_QUERY,
  toRequestListParams,
} from "@/domain/request-list-params";
import type { RequestListResponse, RequestView } from "@/domain/request-list";
import { PROVIDERS_KEY } from "@/features/providers/use-providers";
import { requestDetailsKey } from "@/features/requests/use-request-details";
import { createQueryClient } from "@/lib/query-client";
import { Store } from "@/server/store";
import { applyLiveEvent } from "./apply-live-event";
import { EventFilter } from "./event-filter";

const LIST_KEY = ["requests", "list", toRequestListParams(DEFAULT_LIST_QUERY)];

function providerEvent(version: number, lat: number): LiveEvent {
  return {
    eventId: `EVT-${version}`,
    type: "provider.updated",
    entityId: "PRV-001",
    version,
    occurredAt: "2027-01-01T12:00:00.000Z",
    changes: {
      status: "busy",
      location: { lat, lng: 31 },
      locationUpdatedAt: "2027-01-01T12:00:00.000Z",
    },
  };
}

function acceptedEvent(version: number): LiveEvent {
  return {
    eventId: `EVT-R${version}`,
    type: "request.updated",
    entityId: "REQ-1001",
    version,
    occurredAt: "2027-01-01T12:00:00.000Z",
    changes: {
      status: "accepted",
      providerId: "PRV-006",
      providerName: "Nour Samir",
      updatedAt: "2027-01-01T12:00:00.000Z",
    },
  };
}

describe("applyLiveEvent", () => {
  let client: ReturnType<typeof createQueryClient>;
  let store: Store;

  beforeEach(() => {
    client = createQueryClient(vi.fn());
    store = new Store();
    client.setQueryData<ProviderListResponse>(PROVIDERS_KEY, {
      items: store.listProviders(),
    });
  });

  function getFirstProvider() {
    return client.getQueryData<ProviderListResponse>(PROVIDERS_KEY)!.items[0];
  }

  it("applies a newer event", () => {
    applyLiveEvent(client, providerEvent(2, 30.5));

    expect(getFirstProvider()).toMatchObject({
      name: "Omar Farouk",
      version: 2,
      location: { lat: 30.5, lng: 31 },
    });
  });

  it("ignores duplicate and older events", () => {
    applyLiveEvent(client, providerEvent(5, 30.5));
    const current = getFirstProvider();

    applyLiveEvent(client, providerEvent(5, 99));
    applyLiveEvent(client, providerEvent(3, 99));

    expect(getFirstProvider()).toBe(current);
  });

  it("does not let an old event undo newer data from the API", () => {
    const cancelled = store.cancelRequest("REQ-1001");
    if (!cancelled.ok) throw new Error("Expected REQ-1001 to be pending");
    const key = requestDetailsKey("REQ-1001");
    client.setQueryData<RequestView>(key, cancelled.request);

    applyLiveEvent(client, acceptedEvent(2));

    expect(client.getQueryData(key)).toEqual(cancelled.request);
  });

  it("updates the visible row and asks the API for new counts", () => {
    client.setQueryData<RequestListResponse>(LIST_KEY, {
      ...store.listRequests(DEFAULT_LIST_QUERY),
      counts: store.countByStatus(),
    });

    applyLiveEvent(client, acceptedEvent(2));

    const list = client.getQueryData<RequestListResponse>(LIST_KEY)!;
    expect(list.items.find((item) => item.id === "REQ-1001")).toMatchObject({
      status: "accepted",
      providerName: "Nour Samir",
    });
    expect(client.getQueryState(LIST_KEY)?.isInvalidated).toBe(true);
  });

  it("repeats a first load that an event overtook", async () => {
    const oldProviders = store.listProviders();
    const newProviders = oldProviders.map((provider) => ({
      ...provider,
      version: 2,
    }));
    const slowResponse = Promise.withResolvers<ProviderListResponse>();
    const queryFn = vi
      .fn()
      .mockReturnValueOnce(slowResponse.promise)
      .mockResolvedValue({ items: newProviders });
    client.clear();
    const observer = new QueryObserver<ProviderListResponse>(client, {
      queryKey: PROVIDERS_KEY,
      queryFn,
    });
    const unsubscribe = observer.subscribe(() => {});

    applyLiveEvent(client, providerEvent(2, 30.5));
    slowResponse.resolve({ items: oldProviders });

    await vi.waitFor(() => expect(getFirstProvider().version).toBe(2));
    expect(queryFn).toHaveBeenCalledTimes(2);
    unsubscribe();
  });
});

describe("EventFilter", () => {
  it("accepts each version of an entity once, and only going forward", () => {
    const filter = new EventFilter();
    const versions = [2, 2, 5, 3, 6];

    expect(versions.map((v) => filter.isNew(providerEvent(v, 30)))).toEqual([
      true,
      false,
      true,
      false,
      true,
    ]);
  });

  it("starts again after a reset", () => {
    const filter = new EventFilter();
    filter.isNew(providerEvent(50, 30));
    filter.reset();
    expect(filter.isNew(providerEvent(1, 30))).toBe(true);
  });
});
