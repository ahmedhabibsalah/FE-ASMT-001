"use client";

import { Button } from "@/components/button";
import { ErrorMessage } from "@/components/error-message";
import { DEFAULT_LIST_QUERY } from "@/domain/request-list-params";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { Pagination } from "./pagination";
import { RequestFilters } from "./request-filters";
import { RequestTable } from "./request-table";
import { SummaryCards } from "./summary-cards";
import { useListQueryState } from "./use-list-query-state";
import { useRequestList } from "./use-request-list";

const SEARCH_DELAY_MS = 300;

export function RequestDashboard() {
  const { query, updateQuery } = useListQueryState();
  // Only the search text waits. Other filters apply straight away.
  const search = useDebouncedValue(query.search, SEARCH_DELAY_MS);
  const list = useRequestList({ ...query, search });

  function renderList() {
    if (list.isPending) {
      return (
        <p role="status" className="p-8 text-center text-slate-600">
          Loading requests…
        </p>
      );
    }
    // After a failed background refresh there is still data, so keep showing it.
    if (!list.data) {
      return (
        <ErrorMessage
          title="Requests could not be loaded"
          error={list.error}
          onRetry={() => list.refetch()}
          isRetrying={list.isFetching}
        />
      );
    }
    if (list.data.totalItems === 0) {
      return (
        <div role="status" className="p-8 text-center">
          <p className="mb-4 font-medium">No requests match your filters</p>
          <Button
            variant="secondary"
            onClick={() => updateQuery(DEFAULT_LIST_QUERY)}
          >
            Clear filters
          </Button>
        </div>
      );
    }
    return (
      <>
        <RequestTable
          requests={list.data.items}
          sort={query}
          onSortChange={updateQuery}
          isUpdating={list.isPlaceholderData}
        />
        <Pagination
          result={list.data}
          onPageChange={(page) => updateQuery({ page })}
        />
      </>
    );
  }

  return (
    <div className="space-y-6">
      <SummaryCards counts={list.data?.counts} />
      <section aria-labelledby="requests-heading" className="space-y-4">
        <h2 id="requests-heading" className="text-lg font-semibold">
          Requests
        </h2>
        <RequestFilters query={query} onChange={updateQuery} />
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          {renderList()}
        </div>
      </section>
    </div>
  );
}
