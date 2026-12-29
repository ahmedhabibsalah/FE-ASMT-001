import { NextResponse } from "next/server";
import { ApiError, apiRoute } from "@/server/api-route";
import { requireAdmin } from "@/server/auth-guards";
import { getStore } from "@/server/store";

export const POST = apiRoute(
  async (request, { params }: RouteContext<"/api/requests/[id]/cancel">) => {
    requireAdmin(request);
    const { id } = await params;

    const result = getStore().cancelRequest(id);
    if (result.ok) return NextResponse.json(result.request);

    switch (result.reason) {
      case "not_found":
        throw new ApiError("not_found", `Request ${id} was not found.`);
      case "not_pending":
        throw new ApiError(
          "conflict",
          "Only pending requests can be cancelled.",
        );
    }
  },
);
