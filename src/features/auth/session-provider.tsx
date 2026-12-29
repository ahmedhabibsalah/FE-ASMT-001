"use client";

import { useQuery } from "@tanstack/react-query";
import { createContext, use, type ReactNode } from "react";
import type { SessionInfo, User } from "@/domain/auth";
import { apiFetch } from "@/lib/api-client";

const MIN_CHECK_INTERVAL = 5_000;

const UserContext = createContext<User | null>(null);

function getNextCheckDelay(session: SessionInfo): number {
  const timeLeft = Date.parse(session.expiresAt) - Date.now();
  return Math.max(timeLeft, MIN_CHECK_INTERVAL);
}

interface SessionProviderProps {
  initialSession: SessionInfo;
  children: ReactNode;
}

export function SessionProvider({
  initialSession,
  children,
}: SessionProviderProps) {
  // Asks the server again when the session is due to end. If it has, the 401
  // sends the user to sign in, even if they were idle.
  const { data: session } = useQuery({
    queryKey: ["session"],
    queryFn: ({ signal }) => apiFetch<SessionInfo>("/auth/me", { signal }),
    initialData: initialSession,
    refetchInterval: (query) =>
      getNextCheckDelay(query.state.data ?? initialSession),
    refetchOnWindowFocus: "always",
  });

  return <UserContext value={session.user}>{children}</UserContext>;
}

export function useUser(): User {
  const user = use(UserContext);
  if (!user) throw new Error("useUser must be used inside SessionProvider");
  return user;
}
