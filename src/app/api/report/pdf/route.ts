import { evidencePackToPrintableHtml } from "@/lib/zendesk/export";
import { buildSlaReport } from "@/lib/zendesk/report";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const organizationId = Number(searchParams.get("organizationId") ?? "501");
  const pack = await buildSlaReport({ organizationId });

  return new Response(evidencePackToPrintableHtml(pack), {
    headers: {
      "content-type": "text/html; charset=utf-8"
    }
  });
}
