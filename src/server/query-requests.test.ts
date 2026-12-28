import { describe, expect, it } from "vitest";
import type { RequestListQuery, RequestView } from "@/domain/request-list";
import { queryRequests } from "./query-requests";

const DEFAULT_QUERY: RequestListQuery = {
  search: "",
  status: null,
  sortBy: "id",
  sortDir: "asc",
  page: 1,
  pageSize: 10,
};

function buildRequest(overrides: Partial<RequestView>): RequestView {
  return {
    id: "REQ-1",
    customerName: "Laila Mostafa",
    providerId: null,
    providerName: null,
    status: "pending",
    pickup: { lat: 30, lng: 31 },
    destination: { lat: 30.1, lng: 31.1 },
    createdAt: "2027-01-01T10:00:00.000Z",
    updatedAt: "2027-01-01T10:00:00.000Z",
    version: 1,
    ...overrides,
  };
}

const requests = [
  buildRequest({ id: "REQ-1", customerName: "Laila Mostafa" }),
  buildRequest({
    id: "REQ-2",
    customerName: "Ali Ramadan",
    status: "accepted",
    providerId: "PRV-1",
    providerName: "Omar Farouk",
  }),
  buildRequest({
    id: "REQ-3",
    customerName: "Hana Wael",
    status: "completed",
    providerId: "PRV-2",
    providerName: "Mona Adel",
  }),
  buildRequest({ id: "REQ-4", customerName: "Ali Ramadan" }),
];

function queryIds(overrides: Partial<RequestListQuery>): string[] {
  return queryRequests(requests, { ...DEFAULT_QUERY, ...overrides }).items.map(
    (request) => request.id,
  );
}

describe("queryRequests", () => {
  it.each([
    ["request id", "req-3", ["REQ-3"]],
    ["customer", " ALI ", ["REQ-2", "REQ-4"]],
    ["provider", "mona", ["REQ-3"]],
  ])(
    "searches by %s, ignoring case and outer spaces",
    (_, search, expected) => {
      expect(queryIds({ search })).toEqual(expected);
    },
  );

  it("combines search and status", () => {
    expect(queryIds({ search: "ali", status: "pending" })).toEqual(["REQ-4"]);
  });

  it("sorts in both directions", () => {
    expect(queryIds({ sortDir: "asc" })).toEqual([
      "REQ-1",
      "REQ-2",
      "REQ-3",
      "REQ-4",
    ]);
    expect(queryIds({ sortDir: "desc" })).toEqual([
      "REQ-4",
      "REQ-3",
      "REQ-2",
      "REQ-1",
    ]);
  });

  it("keeps unassigned requests last in both directions", () => {
    expect(queryIds({ sortBy: "providerName", sortDir: "asc" })).toEqual([
      "REQ-3",
      "REQ-2",
      "REQ-1",
      "REQ-4",
    ]);
    expect(queryIds({ sortBy: "providerName", sortDir: "desc" })).toEqual([
      "REQ-2",
      "REQ-3",
      "REQ-1",
      "REQ-4",
    ]);
  });

  it("returns the requested page with its metadata", () => {
    const result = queryRequests(requests, {
      ...DEFAULT_QUERY,
      page: 2,
      pageSize: 3,
    });

    expect(result).toMatchObject({ page: 2, totalItems: 4, totalPages: 2 });
    expect(result.items.map((request) => request.id)).toEqual(["REQ-4"]);
  });

  it("falls back to the last page when the page is out of range", () => {
    const result = queryRequests(requests, {
      ...DEFAULT_QUERY,
      page: 9,
      pageSize: 3,
    });

    expect(result.page).toBe(2);
    expect(result.items).toHaveLength(1);
  });

  it("returns one empty page when nothing matches", () => {
    expect(
      queryRequests(requests, { ...DEFAULT_QUERY, search: "nobody" }),
    ).toMatchObject({ items: [], page: 1, totalItems: 0, totalPages: 1 });
  });
});
