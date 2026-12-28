import { beforeEach, describe, expect, it } from "vitest";
import type { RequestStatus } from "@/domain/types";
import { Store } from "./store";

const SEEDED_AT = new Date("2027-01-01T12:00:00.000Z");
const CANCELLED_AT = new Date("2027-01-01T12:05:00.000Z");

describe("Store", () => {
  let now: Date;
  let store: Store;

  beforeEach(() => {
    now = SEEDED_AT;
    store = new Store(() => now);
  });

  function findByStatus(status: RequestStatus) {
    return store.listRequests({
      search: "",
      status,
      sortBy: "id",
      sortDir: "asc",
      page: 1,
      pageSize: 1,
    }).items[0];
  }

  it("counts requests by status", () => {
    expect(store.countByStatus()).toEqual({
      pending: 12,
      accepted: 5,
      completed: 14,
      cancelled: 5,
    });
  });

  it("adds the provider name to assigned requests", () => {
    expect(findByStatus("accepted").providerName).toBe("Omar Farouk");
    expect(findByStatus("pending").providerName).toBeNull();
  });

  it("returns null for an unknown request", () => {
    expect(store.getRequest("REQ-0")).toBeNull();
  });

  it("cancels a pending request", () => {
    const pending = findByStatus("pending");
    now = CANCELLED_AT;

    expect(store.cancelRequest(pending.id).ok).toBe(true);
    expect(store.getRequest(pending.id)).toEqual({
      ...pending,
      status: "cancelled",
      updatedAt: CANCELLED_AT.toISOString(),
      version: pending.version + 1,
    });
    expect(store.countByStatus()).toMatchObject({ pending: 11, cancelled: 6 });
  });

  it.each(["accepted", "completed", "cancelled"] as const)(
    "refuses to cancel a request that is %s",
    (status) => {
      const request = findByStatus(status);

      expect(store.cancelRequest(request.id)).toEqual({
        ok: false,
        reason: "not_pending",
      });
      expect(store.getRequest(request.id)).toEqual(request);
    },
  );

  it("reports an unknown request when cancelling", () => {
    expect(store.cancelRequest("REQ-0")).toEqual({
      ok: false,
      reason: "not_found",
    });
  });
});
