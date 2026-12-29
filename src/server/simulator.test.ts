import { describe, expect, it } from "vitest";
import type { LiveEvent } from "@/domain/live-event";
import { Simulator } from "./simulator";
import { Store } from "./store";

const NOW = new Date("2027-01-01T12:00:00.000Z");

function runSimulator(ticks: number) {
  const store = new Store(() => NOW);
  const simulator = new Simulator(store);
  const initialProviders = store.listProviders();
  const events: LiveEvent[] = [];
  store.events.subscribe((event) => events.push(event));
  for (let tick = 0; tick < ticks; tick += 1) simulator.tick();
  return { store, events, initialProviders };
}

describe("Simulator", () => {
  it("produces the same events on every run", () => {
    expect(runSimulator(30).events).toEqual(runSimulator(30).events);
  });

  it("moves every provider that is not offline", () => {
    const { store, initialProviders } = runSimulator(1);

    store.listProviders().forEach((provider, index) => {
      const hasMoved =
        provider.location.lat !== initialProviders[index].location.lat;
      expect(hasMoved).toBe(provider.status !== "offline");
    });
  });

  it("accepts and then completes requests", () => {
    expect(runSimulator(5).store.countByStatus()).toMatchObject({
      pending: 11,
      accepted: 6,
    });
    expect(runSimulator(10).store.countByStatus()).toMatchObject({
      pending: 11,
      accepted: 5,
      completed: 15,
    });
  });

  it("keeps each busy provider on exactly one accepted request", () => {
    const { store } = runSimulator(45);
    const busyIds = store
      .listProviders()
      .filter((provider) => provider.status === "busy")
      .map((provider) => provider.id);
    const assignedIds = store
      .listRequestsByStatus("accepted")
      .map((request) => request.providerId);

    expect(assignedIds.sort()).toEqual(busyIds.sort());
  });

  it("always leaves some requests pending", () => {
    expect(runSimulator(1_000).store.countByStatus().pending).toBe(4);
  });

  it("repeats old events without changing the store", () => {
    const { store, events } = runSimulator(14);
    const ids = events.map((event) => event.eventId);
    const repeated = events.filter(
      (event, index) => ids.indexOf(event.eventId) !== index,
    );

    expect(repeated).toHaveLength(2);
    const provider = store
      .listProviders()
      .find((item) => item.id === repeated[0].entityId);
    expect(provider?.version).toBeGreaterThan(repeated[0].version);
  });
});
