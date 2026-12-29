import type { LiveEvent } from "@/domain/live-event";
import type { Coordinates } from "@/domain/types";
import { getStore, type Store } from "./store";

const TICK_MS = 2_000;
const TICKS_PER_STATUS_CHANGE = 5;
const TICKS_PER_REPLAY = 7;
/** Leaves some requests pending, so there is always one to cancel. */
const MIN_PENDING = 4;

const STEP_SIZE = 0.0008;
const TURN_PER_TICK = 0.15;

/** Changes the store in a fixed order, so every run produces the same events. */
export class Simulator {
  private tickCount = 0;
  private replayEvent: LiveEvent | null = null;

  constructor(private readonly store: Store) {}

  tick(): void {
    this.tickCount += 1;
    this.moveProviders();
    if (this.tickCount % TICKS_PER_STATUS_CHANGE === 0) this.changeStatus();
    if (this.tickCount % TICKS_PER_REPLAY === 0) this.replayOldEvent();
  }

  private moveProviders(): void {
    this.store.listProviders().forEach((provider, index) => {
      if (provider.status === "offline") return;
      this.store.moveProvider(provider, this.step(provider.location, index));
    });
  }

  /** Turning a little on every tick keeps each provider on a small loop. */
  private step({ lat, lng }: Coordinates, index: number): Coordinates {
    const angle = index + this.tickCount * TURN_PER_TICK;
    return {
      lat: Number((lat + Math.sin(angle) * STEP_SIZE).toFixed(6)),
      lng: Number((lng + Math.cos(angle) * STEP_SIZE).toFixed(6)),
    };
  }

  /** Takes turns between accepting and completing a request. */
  private changeStatus(): void {
    const isAcceptTurn = (this.tickCount / TICKS_PER_STATUS_CHANGE) % 2 === 1;

    if (isAcceptTurn) {
      const pending = this.store.listRequestsByStatus("pending");
      const provider = this.store
        .listProviders()
        .find((item) => item.status === "available");
      if (provider && pending.length > MIN_PENDING) {
        this.store.acceptRequest(pending[0], provider);
      }
    } else {
      const [accepted] = this.store.listRequestsByStatus("accepted");
      if (accepted) this.store.completeRequest(accepted);
    }
  }

  /**
   * Real streams can repeat events or deliver them late. This sends one old event
   * twice so the client has to ignore it. The store itself does not change.
   */
  private replayOldEvent(): void {
    if (this.replayEvent) {
      this.store.events.publish(this.replayEvent);
      this.store.events.publish(this.replayEvent);
    }
    const unsubscribe = this.store.events.subscribe((event) => {
      this.replayEvent = event;
      unsubscribe();
    });
  }
}

const globalForSimulator = globalThis as typeof globalThis & {
  simulatorTimer?: NodeJS.Timeout;
};

/** Starts on the first live connection and keeps running, even if clients leave. */
export function startSimulator(): void {
  if (globalForSimulator.simulatorTimer) return;
  const simulator = new Simulator(getStore());
  globalForSimulator.simulatorTimer = setInterval(
    () => simulator.tick(),
    TICK_MS,
  );
}
