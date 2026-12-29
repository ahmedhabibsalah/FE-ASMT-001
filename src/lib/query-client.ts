import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { ApiClientError } from "./api-client";

const MAX_RETRIES = 2;

function isTemporary(error: Error): boolean {
  return (
    error instanceof ApiClientError &&
    (error.code === "network_error" || error.code === "server_error")
  );
}

/** Any 401 from an expired session is handled here, not in each component. */
export function createQueryClient(onSessionExpired: () => void): QueryClient {
  const handleError = (error: Error) => {
    if (error instanceof ApiClientError && error.code === "unauthenticated") {
      onSessionExpired();
    }
  };

  return new QueryClient({
    queryCache: new QueryCache({ onError: handleError }),
    mutationCache: new MutationCache({ onError: handleError }),
    defaultOptions: {
      // By default, calls made offline are paused and sent later. An operator should
      // see the failure instead, and a cancellation must never run by surprise.
      mutations: { networkMode: "always" },
      queries: {
        networkMode: "always",
        staleTime: 30_000,
        retry: (failureCount, error) =>
          isTemporary(error) && failureCount < MAX_RETRIES,
      },
    },
  });
}
