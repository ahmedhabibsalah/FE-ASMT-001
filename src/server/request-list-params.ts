import { z } from "zod";
import {
  REQUEST_SORT_FIELDS,
  type RequestListQuery,
} from "@/domain/request-list";
import { REQUEST_STATUSES } from "@/domain/types";
import { ApiError } from "./api-route";

const paramsSchema = z.object({
  search: z.string().max(100).default(""),
  status: z.enum(REQUEST_STATUSES).nullable().default(null),
  sortBy: z.enum(REQUEST_SORT_FIELDS).default("createdAt"),
  sortDir: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

export function parseRequestListParams(
  params: URLSearchParams,
): RequestListQuery {
  const result = paramsSchema.safeParse(Object.fromEntries(params));
  if (!result.success) {
    const fields = result.error.issues.map((issue) => issue.path.join("."));
    throw new ApiError(
      "invalid_input",
      `Invalid query parameters: ${fields.join(", ")}.`,
    );
  }
  return result.data;
}
