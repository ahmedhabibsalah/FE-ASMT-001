import type {
  RequestListQuery,
  RequestPage,
  RequestView,
} from "@/domain/request-list";

function matchesSearch(request: RequestView, search: string): boolean {
  const term = search.trim().toLowerCase();
  return [request.id, request.customerName, request.providerName ?? ""].some(
    (value) => value.toLowerCase().includes(term),
  );
}

function compareRequests(
  a: RequestView,
  b: RequestView,
  { sortBy, sortDir }: RequestListQuery,
): number {
  const left = a[sortBy];
  const right = b[sortBy];

  // The id tie-break keeps rows from moving between pages when values are equal.
  if (left === right) return a.id.localeCompare(b.id);

  // Unassigned requests stay last in both directions.
  if (left === null) return 1;
  if (right === null) return -1;

  const order = left.localeCompare(right);
  return sortDir === "asc" ? order : -order;
}

export function queryRequests(
  requests: RequestView[],
  query: RequestListQuery,
): RequestPage {
  const matches = requests
    .filter(
      (request) =>
        (query.status === null || request.status === query.status) &&
        matchesSearch(request, query.search),
    )
    .sort((a, b) => compareRequests(a, b, query));

  const totalPages = Math.max(1, Math.ceil(matches.length / query.pageSize));
  // Live updates can shrink the results, so fall back to the last valid page.
  const page = Math.min(query.page, totalPages);
  const start = (page - 1) * query.pageSize;

  return {
    items: matches.slice(start, start + query.pageSize),
    page,
    pageSize: query.pageSize,
    totalItems: matches.length,
    totalPages,
  };
}
