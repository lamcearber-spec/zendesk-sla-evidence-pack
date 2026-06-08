import { SlaEvidenceDashboard } from "@/components/SlaEvidenceDashboard";
import { buildSlaReport } from "@/lib/zendesk/report";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function Home({ searchParams }: { searchParams?: Promise<SearchParams> | SearchParams } = {}) {
  const params = searchParams ? await searchParams : {};
  const organizationId = Number(firstParam(params.organizationId) ?? "501");
  const pack = await buildSlaReport({ organizationId });

  return <SlaEvidenceDashboard pack={pack} />;
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
