import { evidencePackToCsv } from "@/lib/zendesk/export";
import { buildSlaReport } from "@/lib/zendesk/report";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const organizationId = Number(searchParams.get("organizationId") ?? "501");
  const pack = await buildSlaReport({ organizationId });

  return new Response(evidencePackToCsv(pack), {
    headers: {
      "content-disposition": `attachment; filename="${pack.organization.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}-sla-evidence.csv"`,
      "content-type": "text/csv; charset=utf-8"
    }
  });
}
