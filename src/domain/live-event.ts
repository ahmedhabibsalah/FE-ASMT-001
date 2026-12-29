import type { RequestView } from "./request-list";
import type { Provider } from "./types";

interface BaseEvent {
  eventId: string;
  entityId: string;
  /** The entity's version after this change. */
  version: number;
  occurredAt: string;
}

export interface RequestUpdatedEvent extends BaseEvent {
  type: "request.updated";
  changes: Pick<
    RequestView,
    "status" | "providerId" | "providerName" | "updatedAt"
  >;
}

export interface ProviderUpdatedEvent extends BaseEvent {
  type: "provider.updated";
  changes: Pick<Provider, "status" | "location" | "locationUpdatedAt">;
}

export type LiveEvent = RequestUpdatedEvent | ProviderUpdatedEvent;

/**
 * Returns the same object if the event is a duplicate or older than what we have.
 * Events carry every field that can change, so skipping a version is safe.
 */
export function applyChanges<T extends { version: number }>(
  entity: T,
  event: { version: number; changes: Partial<T> },
): T {
  if (event.version <= entity.version) return entity;
  return { ...entity, ...event.changes, version: event.version };
}
