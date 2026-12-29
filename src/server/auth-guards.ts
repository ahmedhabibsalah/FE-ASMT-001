import type { NextRequest } from "next/server";
import type { SessionInfo } from "@/domain/auth";
import { ApiError } from "./api-route";
import { getSessionStore, SESSION_COOKIE } from "./sessions";

export function getSession(request: NextRequest): SessionInfo | null {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  return token ? getSessionStore().get(token) : null;
}

export function requireSession(request: NextRequest): SessionInfo {
  const session = getSession(request);
  if (!session) {
    throw new ApiError("unauthenticated", "Sign in to continue.");
  }
  return session;
}

export function requireAdmin(request: NextRequest): SessionInfo {
  const session = requireSession(request);
  if (session.user.role !== "admin") {
    throw new ApiError("forbidden", "Only an Operations Admin can do this.");
  }
  return session;
}
