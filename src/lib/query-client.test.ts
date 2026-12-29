import { describe, expect, it, vi } from "vitest";
import { ApiClientError } from "./api-client";
import { createQueryClient } from "./query-client";

function setup(error: Error) {
  const onSessionExpired = vi.fn();
  const queryFn = vi.fn().mockRejectedValue(error);
  const client = createQueryClient(onSessionExpired);
  const run = () =>
    client.fetchQuery({ queryKey: ["test"], queryFn, retry: false });
  return { onSessionExpired, run };
}

describe("createQueryClient", () => {
  it("reports an expired session", async () => {
    const { onSessionExpired, run } = setup(
      new ApiClientError("unauthenticated", "Sign in to continue."),
    );

    await expect(run()).rejects.toThrow();
    expect(onSessionExpired).toHaveBeenCalledOnce();
  });

  it.each(["invalid_credentials", "forbidden", "network_error"] as const)(
    "keeps the session on a %s error",
    async (code) => {
      const { onSessionExpired, run } = setup(
        new ApiClientError(code, "Error"),
      );

      await expect(run()).rejects.toThrow();
      expect(onSessionExpired).not.toHaveBeenCalled();
    },
  );
});
