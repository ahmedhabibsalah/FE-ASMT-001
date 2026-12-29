import type { RequestStatus, ServiceRequest } from "./types";

export const REQUEST_SORT_FIELDS = [
  "id",
  "customerName",
  "providerName",
  "status",
  "createdAt",
  "updatedAt",
] as const;
export type RequestSortField = (typeof REQUEST_SORT_FIELDS)[number];

export type SortDirection = "asc" | "desc";

export interface RequestView extends ServiceRequest {
  providerName: string | null;
}

export interface RequestListQuery {
  search: string;
  status: RequestStatus | null;
  sortBy: RequestSortField;
  sortDir: SortDirection;
  page: number;
  pageSize: number;
}

export interface RequestPage {
  items: RequestView[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}
export interface RequestListResponse extends RequestPage {
  /** Totals for all requests, whatever filters are applied to the list. */
  counts: Record<RequestStatus, number>;
}
