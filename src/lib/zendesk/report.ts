import { buildEvidencePack } from "./evidence";
import {
  fixtureContract,
  fixtureEvents,
  fixtureOrganizations,
  fixturePolicies,
  fixtureTickets
} from "./fixtures";
import { ZendeskSupportClient, zendeskConfigFromEnv } from "./client";
import type { ContractPeriod, EvidencePack } from "./types";

export interface ReportRequest {
  organizationId?: number;
  contract?: ContractPeriod;
  startTime?: number;
}

export async function buildSlaReport(request: ReportRequest = {}): Promise<EvidencePack> {
  const config = zendeskConfigFromEnv();
  const organizationId = request.organizationId ?? fixtureOrganizations[0].id;
  const contract = request.contract ?? fixtureContract;

  if (!config) {
    return buildEvidencePack({
      organizationId,
      contract,
      events: fixtureEvents,
      organizations: fixtureOrganizations,
      policies: fixturePolicies,
      tickets: fixtureTickets
    });
  }

  const client = new ZendeskSupportClient(config);
  const startTime = request.startTime ?? Math.floor(new Date(contract.start).getTime() / 1000);
  const [policies, events] = await Promise.all([client.listSlaPolicies(), client.listTicketMetricEvents(startTime)]);
  const ticketIds = [...new Set(events.map((event) => event.ticket_id))];
  const tickets = await client.showManyTickets(ticketIds);
  const organizationIds = [...new Set(tickets.map((ticket) => ticket.organization_id).filter((id): id is number => typeof id === "number"))];
  const organizations = await client.showManyOrganizations(organizationIds);
  const pack = buildEvidencePack({
    organizationId,
    contract,
    events,
    organizations,
    policies,
    tickets
  });

  return { ...pack, mode: "live" };
}
