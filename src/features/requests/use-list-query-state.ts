import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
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

  useEffect(() => {
    const params = toRequestListParams(query);
    const { pathname } = window.location;
    window.history.replaceState(
      null,
      "",
      params ? `${pathname}?${params}` : pathname,
    );
  }, [query]);

  /** Goes back to page 1 unless the change itself sets a page. */
  function updateQuery(changes: Partial<RequestListQuery>) {
    setQuery((current) => ({ ...current, page: 1, ...changes }));
  }

  return { query, updateQuery };
}
