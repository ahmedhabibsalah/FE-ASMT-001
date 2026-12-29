// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LiveEvent } from "@/domain/live-event";
import { openLiveConnection } from "./live-connection";

class FakeEventSource {
  static readonly CLOSED = 2;
  static instances: FakeEventSource[] = [];
  static get latest() {
    return FakeEventSource.instances.at(-1)!;
  }

  readyState = 0;
  onopen = () => {};
  onerror = () => {};
  onmessage: (message: { data: string }) => void = () => {};

  constructor() {
    FakeEventSource.instances.push(this);
  }
  close() {
    this.readyState = FakeEventSource.CLOSED;
  }
  receive(version: number) {
    this.onmessage({
      data: JSON.stringify({ entityId: "PRV-001", version }),
    });
  }
}

describe("openLiveConnection", () => {
  const handlers = {
    onStateChange: vi.fn(),
    onConnected: vi.fn(),
    onEvent: vi.fn<(event: LiveEvent) => void>(),
    onRefused: vi.fn(),
  };
  let close: () => void;

  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers();
    vi.stubGlobal("EventSource", FakeEventSource);
    FakeEventSource.instances = [];
    close = openLiveConnection(handlers);
  });

  afterEach(() => {
    close();
    vi.useRealTimers();
  });

  function getReceivedVersions() {
    return handlers.onEvent.mock.calls.map(([event]) => event.version);
  }

  it("passes on new events only", () => {
    FakeEventSource.latest.onopen();
    [2, 2, 4, 3].forEach((version) => FakeEventSource.latest.receive(version));

    expect(getReceivedVersions()).toEqual([2, 4]);
  });

  it("resynchronizes after a dropped connection comes back", () => {
    const source = FakeEventSource.latest;
    source.onopen();
    source.receive(50);
    source.onerror();
    expect(handlers.onStateChange).toHaveBeenLastCalledWith("reconnecting");
    expect(handlers.onRefused).not.toHaveBeenCalled();

    source.onopen();
    source.receive(1); // A restarted server counts from the start again.

    expect(handlers.onStateChange).toHaveBeenLastCalledWith("live");
    expect(handlers.onConnected).toHaveBeenCalledTimes(2);
    expect(getReceivedVersions()).toEqual([50, 1]);
  });

  it("tries again later if the server refuses the stream", () => {
    FakeEventSource.latest.close();
    FakeEventSource.latest.onerror();
    expect(handlers.onRefused).toHaveBeenCalledOnce();

    vi.advanceTimersByTime(5_000);
    expect(FakeEventSource.instances).toHaveLength(2);
  });

  it("disconnects while offline and connects again when online", () => {
    window.dispatchEvent(new Event("offline"));
    expect(FakeEventSource.latest.readyState).toBe(FakeEventSource.CLOSED);
    expect(handlers.onStateChange).toHaveBeenLastCalledWith("reconnecting");

    window.dispatchEvent(new Event("online"));
    expect(FakeEventSource.instances).toHaveLength(2);
  });

  it("stops everything when closed", () => {
    FakeEventSource.latest.close();
    FakeEventSource.latest.onerror();
    close();
    vi.advanceTimersByTime(60_000);

    expect(FakeEventSource.instances).toHaveLength(1);
  });
});
