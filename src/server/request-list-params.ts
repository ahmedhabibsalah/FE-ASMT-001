import type { RequestListQuery } from "@/domain/request-list";
import { requestListParamsSchema } from "@/domain/request-list-params";
import { ApiError } from "./api-route";

export function parseRequestListParams(
  params: URLSearchParams,
): RequestListQuery {
  const result = requestListParamsSchema.safeParse(Object.fromEntries(params));
  if (!result.success) {
    const fields = result.error.issues.map((issue) => issue.path.join("."));
    throw new ApiError(
      "invalid_input",
      `Invalid query parameters: ${fields.join(", ")}.`,
    );
  }
  return result.data;
}
