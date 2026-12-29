import type { LiveEvent } from "@/domain/live-event";

/** Remembers the last version seen for each entity on the current connection. */
export class EventFilter {
  private readonly lastVersions = new Map<string, number>();

  isNew({ entityId, version }: LiveEvent): boolean {
    if (version <= (this.lastVersions.get(entityId) ?? 0)) return false;
    this.lastVersions.set(entityId, version);
    return true;
  }

  /** Call after reconnecting: a restarted server counts versions from 1 again. */
  reset(): void {
    this.lastVersions.clear();
  }
}
