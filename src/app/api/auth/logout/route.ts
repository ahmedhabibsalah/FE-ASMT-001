import { NextResponse } from "next/server";
import { apiRoute } from "@/server/api-route";
import { getSessionStore, SESSION_COOKIE } from "@/server/sessions";

export const POST = apiRoute((request) => {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) getSessionStore().delete(token);

  const response = new NextResponse(null, { status: 204 });
  response.cookies.delete(SESSION_COOKIE);
  return response;
});
