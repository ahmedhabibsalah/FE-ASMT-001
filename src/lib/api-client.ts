import type { ApiErrorBody, ApiErrorCode } from "@/domain/api-error";

type ClientErrorCode = ApiErrorCode | "network_error" | "server_error";

export class ApiClientError extends Error {
  constructor(
    readonly code: ClientErrorCode,
    message: string,
  ) {
    super(message);
  }
}

async function toClientError(response: Response): Promise<ApiClientError> {
  const body: ApiErrorBody | null = await response.json().catch(() => null);
  return body?.error
    ? new ApiClientError(body.error.code, body.error.message)
    : new ApiClientError("server_error", "Something went wrong. Try again.");
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, init);
  } catch (error) {
    if (init?.signal?.aborted) throw error;
    throw new ApiClientError(
      "network_error",
      "Could not reach the server. Check your connection and try again.",
    );
  }

  if (!response.ok) throw await toClientError(response);
  return response.status === 204 ? (undefined as T) : response.json();
}

export function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return apiFetch<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
