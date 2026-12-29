import type {
  RequestListQuery,
  RequestPage,
  RequestView,
} from "@/domain/request-list";
import type {
  Coordinates,
  Provider,
  RequestStatus,
  ServiceRequest,
} from "@/domain/types";
import { EventBus } from "./event-bus";
import { queryRequests } from "./query-requests";
import { createSeedData } from "./seed";

export type CancelResult =
  | { ok: true; request: RequestView }
  | { ok: false; reason: "not_found" | "not_pending" };

/**
 * In-memory data source shared by the mock API and the event simulator.
 * Every change publishes an event, so the API and the live stream always agree.
 */
export class Store {
  readonly events = new EventBus();
  private readonly providers: Map<string, Provider>;
  private readonly requests: Map<string, ServiceRequest>;
  private eventCount = 0;

  constructor(private readonly clock: () => Date = () => new Date()) {
    const seed = createSeedData(clock());
    this.providers = new Map(seed.providers.map((item) => [item.id, item]));
    this.requests = new Map(seed.requests.map((item) => [item.id, item]));
  }

  listProviders(): Provider[] {
    return [...this.providers.values()];
  }

  listRequests(query: RequestListQuery): RequestPage {
    const views = [...this.requests.values()].map((item) => this.toView(item));
    return queryRequests(views, query);
  }

  /** In id order. */
  listRequestsByStatus(status: RequestStatus): ServiceRequest[] {
    return [...this.requests.values()].filter((item) => item.status === status);
  }

  getRequest(id: string): RequestView | null {
    const request = this.requests.get(id);
    return request ? this.toView(request) : null;
  }

  countByStatus(): Record<RequestStatus, number> {
    const counts = { pending: 0, accepted: 0, completed: 0, cancelled: 0 };
    for (const request of this.requests.values()) counts[request.status] += 1;
    return counts;
  }

  cancelRequest(id: string): CancelResult {
    const request = this.requests.get(id);
    if (!request) return { ok: false, reason: "not_found" };
    if (request.status !== "pending")
      return { ok: false, reason: "not_pending" };

    return {
      ok: true,
      request: this.saveRequest(request, { status: "cancelled" }),
    };
  }

  acceptRequest(request: ServiceRequest, provider: Provider): void {
    this.saveProvider(provider, { status: "busy" });
    this.saveRequest(request, { status: "accepted", providerId: provider.id });
  }

  completeRequest(request: ServiceRequest): void {
    const provider = this.providers.get(request.providerId ?? "");
    if (provider) this.saveProvider(provider, { status: "available" });
    this.saveRequest(request, { status: "completed" });
  }

  moveProvider(provider: Provider, location: Coordinates): void {
    this.saveProvider(provider, {
      location,
      locationUpdatedAt: this.clock().toISOString(),
    });
  }

  /** Every request change goes through here, so version and updatedAt stay correct. */
  private saveRequest(
    request: ServiceRequest,
    changes: Partial<Pick<ServiceRequest, "status" | "providerId">>,
  ): RequestView {
    const updated: ServiceRequest = {
      ...request,
      ...changes,
      updatedAt: this.clock().toISOString(),
      version: request.version + 1,
    };
    this.requests.set(updated.id, updated);

    const view = this.toView(updated);
    const { status, providerId, providerName, updatedAt } = view;
    this.events.publish({
      ...this.createEventBase(updated),
      type: "request.updated",
      changes: { status, providerId, providerName, updatedAt },
    });
    return view;
  }

  private saveProvider(
    provider: Provider,
    changes: Partial<
      Pick<Provider, "status" | "location" | "locationUpdatedAt">
    >,
  ): void {
    const updated: Provider = {
      ...provider,
      ...changes,
      version: provider.version + 1,
    };
    this.providers.set(updated.id, updated);

    const { status, location, locationUpdatedAt } = updated;
    this.events.publish({
      ...this.createEventBase(updated),
      type: "provider.updated",
      changes: { status, location, locationUpdatedAt },
    });
  }

  private createEventBase(entity: { id: string; version: number }) {
    this.eventCount += 1;
    return {
      eventId: `EVT-${this.eventCount}`,
      entityId: entity.id,
      version: entity.version,
      occurredAt: this.clock().toISOString(),
    };
  }

  private toView(request: ServiceRequest): RequestView {
    const provider = request.providerId
      ? this.providers.get(request.providerId)
      : undefined;
    return { ...request, providerName: provider?.name ?? null };
  }
}

// Next.js can load this module more than once (per route, and on hot reload).
// Keeping the instance on globalThis makes every copy share the same data.
const globalForStore = globalThis as typeof globalThis & { store?: Store };

export function getStore(): Store {
  globalForStore.store ??= new Store();
  return globalForStore.store;
}
