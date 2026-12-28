import { NextResponse, type NextRequest } from "next/server";
import type { ApiErrorBody, ApiErrorCode } from "@/domain/api-error";

const STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  invalid_input: 400,
  invalid_credentials: 401,
  unauthenticated: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
};

export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
  ) {
    super(message);
  }
}

type RouteHandler<Context> = (
  request: NextRequest,
  context: Context,
) => Response | Promise<Response>;

/** Turns a thrown ApiError into a JSON response, so handlers only cover success. */
export function apiRoute<Context>(
  handler: RouteHandler<Context>,
): RouteHandler<Context> {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;

      const body: ApiErrorBody = {
        error: { code: error.code, message: error.message },
      };
      return NextResponse.json(body, { status: STATUS_BY_CODE[error.code] });
    }
  };
}
