import { NextResponse } from "next/server";
import { ApiError, apiRoute } from "@/server/api-route";
import { requireSession } from "@/server/auth-guards";
import { getStore } from "@/server/store";

export const GET = apiRoute(
  async (request, { params }: RouteContext<"/api/requests/[id]">) => {
    requireSession(request);
    const { id } = await params;

    const serviceRequest = getStore().getRequest(id);
    if (!serviceRequest) {
      throw new ApiError("not_found", `Request ${id} was not found.`);
    }
    return NextResponse.json(serviceRequest);
  },
);
