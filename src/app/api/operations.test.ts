import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import type { UserRole } from "@/domain/auth";
import type { RequestListResponse } from "@/domain/request-list";
import type { RequestStatus } from "@/domain/types";
import { getSessionStore, SESSION_COOKIE } from "@/server/sessions";
import { GET as listProviders } from "./providers/route";
import { POST as cancelRequest } from "./requests/[id]/cancel/route";
import { GET as getRequest } from "./requests/[id]/route";
import { GET as listRequests } from "./requests/route";

function buildRequest(role: UserRole | null, query = "") {
  const headers = new Headers();
  if (role) {
    const { token } = getSessionStore().create({
      id: "USR-TEST",
      name: "Test User",
      email: "test@example.com",
      role,
    });
    headers.set("cookie", `${SESSION_COOKIE}=${token}`);
  }
  return new NextRequest(`http://localhost/api/test${query}`, { headers });
}

function withId(id: string) {
  return { params: Promise.resolve({ id }) };
}

async function fetchList(query: string): Promise<RequestListResponse> {
  const response = await listRequests(buildRequest("viewer", query), {});
  expect(response.status).toBe(200);
  return response.json();
}

async function findIdByStatus(status: RequestStatus): Promise<string> {
  const { items } = await fetchList(`?status=${status}`);
  return items[0].id;
}

describe("access without a session", () => {
  it("returns 401 from every endpoint", async () => {
    const guest = buildRequest(null);
    const responses = await Promise.all([
      listRequests(guest, {}),
      getRequest(guest, withId("REQ-1001")),
      cancelRequest(guest, withId("REQ-1001")),
      listProviders(guest, {}),
    ]);

    expect(responses.map((response) => response.status)).toEqual([
      401, 401, 401, 401,
    ]);
  });
});

describe("GET /requests", () => {
  it("returns the newest requests first by default", async () => {
    const { items, ...rest } = await fetchList("");
    const createdTimes = items.map((item) => item.createdAt);

    expect(createdTimes).toEqual([...createdTimes].sort().reverse());
    expect(rest).toMatchObject({
      page: 1,
      pageSize: 10,
      totalItems: 36,
      totalPages: 4,
    });
  });

  it("applies filters to the list but not to the counts", async () => {
    const all = await fetchList("");
    const filtered = await fetchList(
      "?status=completed&search=mona&sortBy=id&sortDir=asc&pageSize=1&page=2",
    );

    expect(filtered).toMatchObject({ page: 2, totalItems: 2, totalPages: 2 });
    expect(filtered.items).toHaveLength(1);
    expect(filtered.items[0]).toMatchObject({
      status: "completed",
      providerName: "Mona Adel",
    });
    expect(filtered.counts).toEqual(all.counts);
  });

  it.each(["status=unknown", "sortBy=version", "page=0", "pageSize=500"])(
    "rejects ?%s with 400",
    async (query) => {
      const response = await listRequests(
        buildRequest("viewer", `?${query}`),
        {},
      );
      expect(response.status).toBe(400);
    },
  );
});

describe("GET /requests/:id", () => {
  it("returns the request details", async () => {
    const response = await getRequest(
      buildRequest("viewer"),
      withId("REQ-1001"),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      id: "REQ-1001",
      pickup: { lat: expect.any(Number), lng: expect.any(Number) },
      destination: { lat: expect.any(Number), lng: expect.any(Number) },
    });
  });

  it("returns 404 for an unknown request", async () => {
    const response = await getRequest(buildRequest("viewer"), withId("REQ-0"));
    expect(response.status).toBe(404);
  });
});

describe("POST /requests/:id/cancel", () => {
  it("lets an admin cancel a pending request once", async () => {
    const id = await findIdByStatus("pending");
    const before = await fetchList("");

    const first = await cancelRequest(buildRequest("admin"), withId(id));
    expect(first.status).toBe(200);
    expect(await first.json()).toMatchObject({ id, status: "cancelled" });

    const second = await cancelRequest(buildRequest("admin"), withId(id));
    expect(second.status).toBe(409);

    const after = await fetchList("");
    expect(after.counts.pending).toBe(before.counts.pending - 1);
    expect(after.counts.cancelled).toBe(before.counts.cancelled + 1);
  });

  it("returns 403 for a viewer and leaves the request pending", async () => {
    const id = await findIdByStatus("pending");

    const response = await cancelRequest(buildRequest("viewer"), withId(id));
    expect(response.status).toBe(403);

    const details = await getRequest(buildRequest("viewer"), withId(id));
    expect(await details.json()).toMatchObject({ status: "pending" });
  });

  it("returns 409 for a request that is not pending", async () => {
    const id = await findIdByStatus("accepted");
    const response = await cancelRequest(buildRequest("admin"), withId(id));
    expect(response.status).toBe(409);
  });

  it("returns 404 for an unknown request", async () => {
    const response = await cancelRequest(
      buildRequest("admin"),
      withId("REQ-0"),
    );
    expect(response.status).toBe(404);
  });
});

describe("GET /providers", () => {
  it("returns provider status and latest coordinates", async () => {
    const response = await listProviders(buildRequest("viewer"), {});
    const { items } = await response.json();

    expect(items).toHaveLength(8);
    expect(items[0]).toMatchObject({
      id: "PRV-001",
      status: "busy",
      location: { lat: expect.any(Number), lng: expect.any(Number) },
      locationUpdatedAt: expect.any(String),
    });
  });
});
