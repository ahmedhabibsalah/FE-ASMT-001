import { randomBytes } from "node:crypto";
import { z } from "zod";
import type { SessionInfo, User } from "@/domain/auth";

export const SESSION_COOKIE = "session";

export const SESSION_TTL_SECONDS = z.coerce
  .number()
  .int()
  .positive()
  .default(30 * 60)
  .parse(process.env.SESSION_TTL_SECONDS);

export class SessionStore {
  private readonly sessions = new Map<string, SessionInfo>();

  constructor(
    private readonly ttlSeconds: number,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  /** Returns an opaque token. The user and role never leave the server. */
  create(user: User): { token: string; session: SessionInfo } {
    this.removeExpired();

    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(this.clock().getTime() + this.ttlSeconds * 1000);
    const session = { user, expiresAt: expiresAt.toISOString() };
    this.sessions.set(token, session);
    return { token, session };
  }

  get(token: string): SessionInfo | null {
    const session = this.sessions.get(token);
    return session && !this.isExpired(session) ? session : null;
  }

  delete(token: string): void {
    this.sessions.delete(token);
  }

  private isExpired(session: SessionInfo): boolean {
    return this.clock().getTime() >= Date.parse(session.expiresAt);
  }

  private removeExpired(): void {
    for (const [token, session] of this.sessions) {
      if (this.isExpired(session)) this.sessions.delete(token);
    }
  }
}

// Shared through globalThis for the same reason as the data store.
const globalForSessions = globalThis as typeof globalThis & {
  sessionStore?: SessionStore;
};

export function getSessionStore(): SessionStore {
  globalForSessions.sessionStore ??= new SessionStore(SESSION_TTL_SECONDS);
  return globalForSessions.sessionStore;
}
