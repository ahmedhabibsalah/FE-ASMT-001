"use client";

import { useQueryClient } from "@tanstack/react-query";
import { createContext, use, useEffect, useState, type ReactNode } from "react";
import { applyLiveEvent, resynchronize } from "./apply-live-event";
import { openLiveConnection, type ConnectionState } from "./live-connection";

const ConnectionContext = createContext<ConnectionState>("connecting");

/** Keeps one live connection open for all dashboard pages. */
export function LiveProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<ConnectionState>("connecting");

  useEffect(
    () =>
      openLiveConnection({
        onStateChange: setState,
        onConnected: () => resynchronize(queryClient),
        onEvent: (event) => applyLiveEvent(queryClient, event),
        // If the session has ended, this check sends the user to sign in.
        onRefused: () =>
          void queryClient.invalidateQueries({ queryKey: ["session"] }),
      }),
    [queryClient],
  );

  return <ConnectionContext value={state}>{children}</ConnectionContext>;
}

export function useConnectionState(): ConnectionState {
  return use(ConnectionContext);
}
