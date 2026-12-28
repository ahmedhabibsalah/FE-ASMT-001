import { NextResponse } from "next/server";
import { apiRoute } from "@/server/api-route";
import { requireSession } from "@/server/auth-guards";

export const GET = apiRoute((request) =>
  NextResponse.json(requireSession(request)),
);
