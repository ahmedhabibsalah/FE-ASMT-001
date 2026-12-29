import { useSearchParams } from "next/navigation";
import { useState } from "react";
import type { RequestListQuery } from "@/domain/request-list";
import {
  DEFAULT_LIST_QUERY,
  requestListParamsSchema,
  toRequestListParams,
} from "@/domain/request-list-params";

/** Holds the list filters and mirrors them in the URL, so a view can be shared. */
export function useListQueryState() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState<RequestListQuery>(() => {
    const parsed = requestListParamsSchema.safeParse(
      Object.fromEntries(searchParams),
    );
    return parsed.success ? parsed.data : DEFAULT_LIST_QUERY;
  });

  /** Goes back to page 1 unless the change itself sets a page. */
  function updateQuery(changes: Partial<RequestListQuery>) {
    const nextQuery = { ...query, page: 1, ...changes };
    setQuery(nextQuery);

    // Don't move this to an effect. Running it while the page loads overwrites
    // the history entry that Next.js needs for the Back button.
    const params = toRequestListParams(nextQuery);
    const { pathname } = window.location;
    window.history.replaceState(
      null,
      "",
      params ? `${pathname}?${params}` : pathname,
    );
  }

  return { query, updateQuery };
}
