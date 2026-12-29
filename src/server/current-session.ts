import { cookies } from "next/headers";
import type { SessionInfo } from "@/domain/auth";
import { getSessionStore, SESSION_COOKIE } from "./sessions";

/** For server components. API routes use requireSession instead. */
export async function getCurrentSession(): Promise<SessionInfo | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? getSessionStore().get(token) : null;
}
