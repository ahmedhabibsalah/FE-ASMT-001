import type { LiveEvent } from "@/domain/live-event";
import { EventFilter } from "./event-filter";

const RETRY_DELAY_MS = 5_000;

export type ConnectionState = "connecting" | "live" | "reconnecting";

interface LiveConnectionOptions {
  onStateChange: (state: ConnectionState) => void;
  /** Runs on every connection, because events may have been missed before it. */
  onConnected: () => void;
  onEvent: (event: LiveEvent) => void;
  /** The server refused the stream, for example because the session ended. */
  onRefused: () => void;
}

/** Opens the event stream and keeps it open. Returns a function that closes it. */
export function openLiveConnection({
  onStateChange,
  onConnected,
  onEvent,
  onRefused,
}: LiveConnectionOptions): () => void {
  const filter = new EventFilter();
  let source: EventSource | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;

  function disconnect() {
    clearTimeout(retryTimer);
    source?.close();
    source = null;
  }

  function connect() {
    disconnect();
    const current = new EventSource("/api/events");
    source = current;

    current.onopen = () => {
      filter.reset();
      onStateChange("live");
      onConnected();
    };
    current.onmessage = ({ data }: MessageEvent<string>) => {
      const event: LiveEvent = JSON.parse(data);
      if (filter.isNew(event)) onEvent(event);
    };
    current.onerror = () => {
      onStateChange("reconnecting");
      // The browser retries a dropped connection, but gives up on an HTTP error.
      if (current.readyState === EventSource.CLOSED) {
        onRefused();
        clearTimeout(retryTimer);
        retryTimer = setTimeout(connect, RETRY_DELAY_MS);
      }
    };
  }

  function handleOffline() {
    disconnect();
    onStateChange("reconnecting");
  }

  connect();
  window.addEventListener("offline", handleOffline);
  window.addEventListener("online", connect);

  return () => {
    disconnect();
    window.removeEventListener("offline", handleOffline);
    window.removeEventListener("online", connect);
  };
}
