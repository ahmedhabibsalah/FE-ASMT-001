import { describe, expect, it } from "vitest";
import { REQUEST_STATUSES } from "@/domain/types";
import { createSeedData } from "./seed";

const NOW = new Date("2027-01-01T12:00:00.000Z");

describe("createSeedData", () => {
  const { providers, requests } = createSeedData(NOW);

  it("meets the assessment minimums", () => {
    expect(requests.length).toBeGreaterThanOrEqual(30);
    expect(providers.length).toBeGreaterThanOrEqual(5);
    expect(new Set(requests.map((request) => request.status))).toEqual(
      new Set(REQUEST_STATUSES),
    );
  });

  it("uses unique ids", () => {
    const ids = [...requests, ...providers].map((entity) => entity.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives each busy provider exactly one accepted request", () => {
    const busyIds = providers
      .filter((provider) => provider.status === "busy")
      .map((provider) => provider.id);
    const assignedIds = requests
      .filter((request) => request.status === "accepted")
      .map((request) => request.providerId);

    expect(assignedIds.sort()).toEqual(busyIds.sort());
  });

  it("never assigns a provider to a pending request", () => {
    const pending = requests.filter((request) => request.status === "pending");
    expect(pending.every((request) => request.providerId === null)).toBe(true);
  });

  it("returns the same data for the same time", () => {
    expect(createSeedData(NOW)).toEqual({ providers, requests });
  });
});
