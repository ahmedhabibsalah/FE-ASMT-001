import type { LiveEvent } from "@/domain/live-event";
import { apiRoute } from "@/server/api-route";
import { getSession, requireSession } from "@/server/auth-guards";
import { startSimulator } from "@/server/simulator";
import { getStore } from "@/server/store";

const RECONNECT_DELAY_MS = 3_000;

/** Server-Sent Events stream of live changes. */
export const GET = apiRoute((request) => {
  requireSession(request);
  startSimulator();

  const encoder = new TextEncoder();
  let unsubscribe = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (text: string) => controller.enqueue(encoder.encode(text));

      unsubscribe = getStore().events.subscribe((event: LiveEvent) => {
        // A stream can outlive its session, so check again before each event.
        if (!getSession(request)) {
          unsubscribe();
          controller.close();
          return;
        }
        send(`id: ${event.eventId}\ndata: ${JSON.stringify(event)}\n\n`);
      });

      send(`retry: ${RECONNECT_DELAY_MS}\n\n`);
    },
    cancel() {
      unsubscribe();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      // no-transform stops compression, which would hold events back.
      "Cache-Control": "no-cache, no-transform",
    },
  });
});
