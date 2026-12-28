import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, apiRoute } from "@/server/api-route";
import {
  getSessionStore,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
} from "@/server/sessions";
import { findUserByCredentials } from "@/server/users";

const loginSchema = z.object({
  email: z.string().min(1),
  password: z.string().min(1),
});

export const POST = apiRoute(async (request) => {
  const body = loginSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    throw new ApiError("invalid_input", "Email and password are required.");
  }

  const user = findUserByCredentials(body.data.email, body.data.password);
  if (!user) {
    throw new ApiError("invalid_credentials", "Incorrect email or password.");
  }

  const { token, session } = getSessionStore().create(user);
  const response = NextResponse.json(session);
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    // Some browsers reject Secure cookies on http://localhost.
    secure: request.nextUrl.protocol === "https:",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return response;
});
