import { NextResponse } from "next/server";
import { buildSlaReport } from "@/lib/zendesk/report";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const organizationId = Number(searchParams.get("organizationId") ?? "501");
  const pack = await buildSlaReport({ organizationId });

  return NextResponse.json(pack);
}
