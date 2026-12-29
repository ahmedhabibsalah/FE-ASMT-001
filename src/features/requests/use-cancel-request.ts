import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { RequestView } from "@/domain/request-list";
import { apiPost } from "@/lib/api-client";
import { requestDetailsKey } from "./use-request-details";

export function useCancelRequest(id: string) {
  const queryClient = useQueryClient();
  const mutationKey = ["cancel-request", id];

  const mutation = useMutation({
    mutationKey,
    mutationFn: () =>
      apiPost<RequestView>(`/requests/${encodeURIComponent(id)}/cancel`),
    onSuccess: (request) =>
      queryClient.setQueryData(requestDetailsKey(id), request),
    // Refresh after a failure too: the request may have changed, or the
    // cancellation may have worked and only the response was lost.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["requests"] });
    },
  });

  function cancelRequest() {
    // isPending only updates on the next render, so a very fast second click
    // could get past a disabled button. This check is immediate.
    if (queryClient.isMutating({ mutationKey }) === 0) mutation.mutate();
  }

  return { ...mutation, cancelRequest };
}
