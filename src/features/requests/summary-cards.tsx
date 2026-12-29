import { REQUEST_STATUSES, type RequestStatus } from "@/domain/types";
import { STATUS_LABELS } from "./request-status";

interface SummaryCardsProps {
  counts: Record<RequestStatus, number> | undefined;
}

export function SummaryCards({ counts }: SummaryCardsProps) {
  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {REQUEST_STATUSES.map((status) => (
        <div
          key={status}
          className="rounded-lg border border-slate-200 bg-white p-4"
        >
          <dt className="text-sm text-slate-600">{STATUS_LABELS[status]}</dt>
          <dd className="mt-1 text-3xl font-semibold tabular-nums">
            {counts ? counts[status] : "–"}
          </dd>
        </div>
      ))}
    </dl>
  );
}
