"use client";

import type { ConnectionState } from "./live-connection";
import { useConnectionState } from "./live-provider";

const DISPLAY: Record<ConnectionState, { label: string; dot: string }> = {
  connecting: { label: "Connecting…", dot: "bg-slate-400" },
  live: { label: "Live", dot: "bg-green-600" },
  reconnecting: { label: "Reconnecting…", dot: "bg-amber-500" },
};

export function ConnectionStatus() {
  const { label, dot } = DISPLAY[useConnectionState()];

  return (
    <p role="status" className="flex items-center gap-2 text-sm text-slate-700">
      <span aria-hidden="true" className={`size-2.5 rounded-full ${dot}`} />
      <span className="sr-only">Live updates:</span>
      <span>{label}</span>
    </p>
  );
}
