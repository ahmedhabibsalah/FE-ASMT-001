import { beforeEach, describe, expect, it } from "vitest";
import type { User } from "@/domain/auth";
import { SessionStore } from "./sessions";

const USER: User = {
  id: "USR-1",
  name: "Test User",
  email: "test@example.com",
  role: "viewer",
};
const START = Date.parse("2027-01-01T12:00:00.000Z");

describe("SessionStore", () => {
  let now: number;
  let sessions: SessionStore;

  beforeEach(() => {
    now = START;
    sessions = new SessionStore(60, () => new Date(now));
  });

  it("returns the session until it expires", () => {
    const { token, session } = sessions.create(USER);

    now = START + 59_999;
    expect(sessions.get(token)).toEqual(session);

    now = START + 60_000;
    expect(sessions.get(token)).toBeNull();
  });

  it("does not return a deleted session", () => {
    const { token } = sessions.create(USER);
    sessions.delete(token);
    expect(sessions.get(token)).toBeNull();
  });

  it("creates a different token for every session", () => {
    expect(sessions.create(USER).token).not.toBe(sessions.create(USER).token);
  });
});
