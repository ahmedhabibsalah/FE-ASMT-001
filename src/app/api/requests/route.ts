import { NextResponse } from "next/server";
import type { RequestListResponse } from "@/domain/request-list";
import { apiRoute } from "@/server/api-route";
import { requireSession } from "@/server/auth-guards";
import { parseRequestListParams } from "@/server/request-list-params";
import { getStore } from "@/server/store";

export const GET = apiRoute((request) => {
  requireSession(request);
  const query = parseRequestListParams(request.nextUrl.searchParams);
  const store = getStore();

  const body: RequestListResponse = {
    ...store.listRequests(query),
    counts: store.countByStatus(),
  };
  return NextResponse.json(body);
});
