import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { LiveEvent } from "@/domain/live-event";
import { getSessionStore, SESSION_COOKIE } from "@/server/sessions";
import { getStore } from "@/server/store";
import { GET as openStream } from "./route";

async function connect() {
  const { token } = getSessionStore().create({
    id: "USR-TEST",
    name: "Test User",
    email: "test@example.com",
    role: "viewer",
  });
  const request = new NextRequest("http://localhost/api/events", {
    headers: { cookie: `${SESSION_COOKIE}=${token}` },
  });
  const response = await openStream(request, {});
  const reader = response
    .body!.pipeThrough(new TextDecoderStream())
    .getReader();
  await reader.read(); // The first message only sets the reconnect delay.
  return { response, reader, token };
}

function parseEvent(message: string | undefined): LiveEvent {
  return JSON.parse(message?.match(/^data: (.*)$/m)?.[1] ?? "null");
}

describe("GET /events", () => {
  // Stops the simulator timer, so only this test's changes are in the stream.
  beforeAll(() => {
    vi.useFakeTimers();
  });
  afterAll(() => {
    vi.useRealTimers();
  });

  it("returns 401 without a session", async () => {
    const request = new NextRequest("http://localhost/api/events");
    expect((await openStream(request, {})).status).toBe(401);
  });

  it("streams a change made through the API", async () => {
    const { response, reader } = await connect();
    getStore().cancelRequest("REQ-1001");
    const event = parseEvent((await reader.read()).value);

    expect(response.headers.get("content-type")).toBe("text/event-stream");
    expect(event).toMatchObject({
      type: "request.updated",
      entityId: "REQ-1001",
      version: 2,
      changes: { status: "cancelled" },
    });
    await reader.cancel();
  });

  it("closes once the session has ended", async () => {
    const { reader, token } = await connect();
    getSessionStore().delete(token);
    getStore().cancelRequest("REQ-1002");

    expect((await reader.read()).done).toBe(true);
  });
});
