import { describe, expect, it } from "vitest";
import type { Provider } from "@/domain/types";
import { formatAge, isLocationStale } from "./provider-status";

const NOW = Date.parse("2027-01-01T12:00:00.000Z");

function secondsAgo(seconds: number): string {
  return new Date(NOW - seconds * 1000).toISOString();
}

describe("isLocationStale", () => {
  it.each([
    [15, false],
    [16, true],
  ])("for a location %i seconds old returns %s", (age, expected) => {
    const provider: Provider = {
      id: "PRV-001",
      name: "Omar Farouk",
      status: "busy",
      location: { lat: 30, lng: 31 },
      locationUpdatedAt: secondsAgo(age),
      version: 1,
    };
    expect(isLocationStale(provider, NOW)).toBe(expected);
  });
});

describe("formatAge", () => {
  it.each([
    [-3, "just now"],
    [4, "just now"],
    [42, "42 sec ago"],
    [150, "2 min ago"],
    [7_300, "2 hr ago"],
  ])("formats %i seconds as %s", (seconds, expected) => {
    expect(formatAge(secondsAgo(seconds), NOW)).toBe(expected);
  });
});
