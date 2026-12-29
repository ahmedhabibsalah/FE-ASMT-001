"use client";

import type { ReactNode } from "react";
import { ErrorMessage } from "@/components/error-message";
import type { RequestView } from "@/domain/request-list";
import type { Coordinates } from "@/domain/types";
import { useUser } from "@/features/auth/session-provider";
import { ApiClientError } from "@/lib/api-client";
import { formatDateTime } from "@/lib/format";
import { CancelRequestDialog } from "./cancel-request-dialog";
import { StatusBadge } from "./request-status";
import { useCancelRequest } from "./use-cancel-request";
import { useRequestDetails } from "./use-request-details";

function formatCoordinates({ lat, lng }: Coordinates): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-slate-600">{label}</dt>
      <dd className="mt-1 font-medium">{children}</dd>
    </div>
  );
}

function RequestFields({ request }: { request: RequestView }) {
  return (
    <dl className="grid gap-6 sm:grid-cols-2">
      <Field label="Customer">{request.customerName}</Field>
      <Field label="Assigned provider">
        {request.providerName ?? "Unassigned"}
      </Field>
      <Field label="Pickup">{formatCoordinates(request.pickup)}</Field>
      <Field label="Destination">
        {formatCoordinates(request.destination)}
      </Field>
      <Field label="Created">{formatDateTime(request.createdAt)}</Field>
      <Field label="Last updated">{formatDateTime(request.updatedAt)}</Field>
    </dl>
  );
}

// Defined outside the component so React only calls it when the element mounts.
function focusOnMount(element: HTMLElement | null) {
  element?.focus();
}

/** Takes focus when it appears, because the dialog that had focus is gone. */
function CancelResult({ children }: { children: ReactNode }) {
  return (
    <p
      ref={focusOnMount}
      tabIndex={-1}
      role="status"
      className="mb-6 rounded-md bg-slate-200 p-3 text-sm"
    >
      {children}
    </p>
  );
}

export function RequestDetails({ id }: { id: string }) {
  const user = useUser();
  const details = useRequestDetails(id);
  const cancel = useCancelRequest(id);

  if (details.isPending) {
    return (
      <p role="status" className="p-8 text-center text-slate-600">
        Loading request…
      </p>
    );
  }

  if (!details.data) {
    const { error } = details;
    if (error instanceof ApiClientError && error.code === "not_found") {
      return (
        <p role="alert" className="p-8 text-center font-medium">
          {error.message}
        </p>
      );
    }
    return (
      <ErrorMessage
        title="The request could not be loaded"
        error={error}
        onRetry={() => details.refetch()}
        isRetrying={details.isFetching}
      />
    );
  }

  const request = details.data;
  const isPending = request.status === "pending";

  return (
    <article className="rounded-lg border border-slate-200 bg-white p-6">
      {!isPending && cancel.isSuccess && (
        <CancelResult>The request was cancelled.</CancelResult>
      )}
      {!isPending && cancel.isError && (
        <CancelResult>
          The request is no longer pending. Its current status is shown below.
        </CancelResult>
      )}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold">{request.id}</h1>
          <StatusBadge status={request.status} />
        </div>
        {isPending && user.role === "admin" && (
          <CancelRequestDialog
            requestId={request.id}
            error={cancel.error}
            isPending={cancel.isPending}
            onOpen={cancel.reset}
            onConfirm={cancel.cancelRequest}
          />
        )}
      </header>
      <RequestFields request={request} />
    </article>
  );
}
