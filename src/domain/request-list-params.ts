import { z } from "zod";
import { REQUEST_SORT_FIELDS, type RequestListQuery } from "./request-list";
import { REQUEST_STATUSES } from "./types";

export const MAX_SEARCH_LENGTH = 100;

/** Shared by the API and the dashboard URL, so both accept the same values. */
export const requestListParamsSchema = z.object({
  search: z.string().max(MAX_SEARCH_LENGTH).default(""),
  status: z.enum(REQUEST_STATUSES).nullable().default(null),
  sortBy: z.enum(REQUEST_SORT_FIELDS).default("createdAt"),
  sortDir: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

export const DEFAULT_LIST_QUERY: RequestListQuery =
  requestListParamsSchema.parse({});

/** Leaves out default values to keep URLs short. */
export function toRequestListParams(query: RequestListQuery): string {
  const defaults = new Map<string, unknown>(Object.entries(DEFAULT_LIST_QUERY));
  const changed = Object.entries(query).filter(
    ([key, value]) => value !== defaults.get(key),
  );
  return new URLSearchParams(
    changed.map(([key, value]) => [key, String(value)]),
  ).toString();
}
