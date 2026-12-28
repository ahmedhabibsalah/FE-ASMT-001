import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { apiRoute } from "@/server/api-route";
import { requireAdmin } from "@/server/auth-guards";
import { SESSION_COOKIE } from "@/server/sessions";
import { POST as login } from "./login/route";
import { POST as logout } from "./logout/route";
import { GET as me } from "./me/route";

const ADMIN = { email: "admin@example.com", password: "admin-test-123" };
const VIEWER = { email: "viewer@example.com", password: "viewer-test-123" };

const adminOnly = apiRoute((request) => {
  requireAdmin(request);
  return new Response(null, { status: 204 });
});

function buildRequest(options: { token?: string; body?: unknown } = {}) {
  return new NextRequest("http://localhost/api/test", {
    method: "POST",
    headers: options.token
      ? { cookie: `${SESSION_COOKIE}=${options.token}` }
      : {},
    body: options.body ? JSON.stringify(options.body) : null,
  });
}

async function signIn(credentials: typeof ADMIN): Promise<string> {
  const response = await login(buildRequest({ body: credentials }), {});
  const token = response.headers
    .get("set-cookie")
    ?.match(new RegExp(`${SESSION_COOKIE}=(\\w+)`))?.[1];
  if (!token) throw new Error("Sign-in did not set a session cookie");
  return token;
}

describe("auth API", () => {
  it("starts a session with an HTTP-only cookie", async () => {
    const response = await login(buildRequest({ body: ADMIN }), {});

    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toMatch(/HttpOnly/i);
    expect(await response.json()).toMatchObject({ user: { role: "admin" } });
  });

  it.each([
    ["a wrong password", { ...ADMIN, password: "wrong" }],
    ["an unknown email", { ...ADMIN, email: "nobody@example.com" }],
  ])("gives the same 401 for %s", async (_, body) => {
    const response = await login(buildRequest({ body }), {});

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      error: {
        code: "invalid_credentials",
        message: "Incorrect email or password.",
      },
    });
  });

  it("rejects a missing body with 400", async () => {
    expect((await login(buildRequest(), {})).status).toBe(400);
  });

  it("returns the current user", async () => {
    const token = await signIn(VIEWER);
    const response = await me(buildRequest({ token }), {});

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      user: { email: VIEWER.email, role: "viewer" },
    });
  });

  it("returns 401 without a valid session", async () => {
    expect((await me(buildRequest(), {})).status).toBe(401);
    expect((await me(buildRequest({ token: "fake" }), {})).status).toBe(401);
  });

  it("ends the session on the server when signing out", async () => {
    const token = await signIn(ADMIN);

    expect((await logout(buildRequest({ token }), {})).status).toBe(204);
    expect((await me(buildRequest({ token }), {})).status).toBe(401);
  });
});

describe("requireAdmin", () => {
  it("allows an admin, blocks a viewer with 403 and a guest with 401", async () => {
    const adminToken = await signIn(ADMIN);
    const viewerToken = await signIn(VIEWER);

    expect(
      (await adminOnly(buildRequest({ token: adminToken }), {})).status,
    ).toBe(204);
    expect(
      (await adminOnly(buildRequest({ token: viewerToken }), {})).status,
    ).toBe(403);
    expect((await adminOnly(buildRequest(), {})).status).toBe(401);
  });
});
