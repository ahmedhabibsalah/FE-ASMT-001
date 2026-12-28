export type ApiErrorCode =
  | "invalid_input"
  | "invalid_credentials"
  | "unauthenticated"
  | "forbidden"
  | "not_found"
  | "conflict";

export interface ApiErrorBody {
  error: { code: ApiErrorCode; message: string };
}
