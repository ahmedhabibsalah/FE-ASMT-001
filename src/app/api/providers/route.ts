import { NextResponse } from "next/server";
import type { ProviderListResponse } from "@/domain/provider-list";
import { apiRoute } from "@/server/api-route";
import { requireSession } from "@/server/auth-guards";
import { getStore } from "@/server/store";

export const GET = apiRoute((request) => {
  requireSession(request);
  const body: ProviderListResponse = { items: getStore().listProviders() };
  return NextResponse.json(body);
});
