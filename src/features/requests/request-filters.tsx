import type { RequestListQuery } from "@/domain/request-list";
import { MAX_SEARCH_LENGTH } from "@/domain/request-list-params";
import { REQUEST_STATUSES } from "@/domain/types";
import { STATUS_LABELS } from "./request-status";

const FIELD_CLASS =
  "mt-1 block w-full rounded-md border border-slate-400 bg-white px-3 py-2 focus-visible:outline-2 focus-visible:outline-blue-700";

interface RequestFiltersProps {
  query: RequestListQuery;
  onChange: (changes: Partial<RequestListQuery>) => void;
}

export function RequestFilters({ query, onChange }: RequestFiltersProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row">
      <label className="flex-1 text-sm font-medium">
        Search
        <input
          type="search"
          placeholder="Request ID, customer or provider"
          maxLength={MAX_SEARCH_LENGTH}
          value={query.search}
          onChange={(event) => onChange({ search: event.target.value })}
          className={FIELD_CLASS}
        />
      </label>
      <label className="text-sm font-medium sm:w-48">
        Status
        <select
          value={query.status ?? ""}
          onChange={(event) =>
            onChange({
              status:
                REQUEST_STATUSES.find(
                  (status) => status === event.target.value,
                ) ?? null,
            })
          }
          className={FIELD_CLASS}
        >
          <option value="">All statuses</option>
          {REQUEST_STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
