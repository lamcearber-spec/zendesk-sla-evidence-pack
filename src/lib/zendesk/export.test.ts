import { describe, expect, it } from "vitest";
import { buildEvidencePack } from "./evidence";
import { evidencePackToCsv, evidencePackToPrintableHtml } from "./export";
import {
  fixtureContract,
  fixtureEvents,
  fixtureOrganizations,
  fixturePolicies,
  fixtureTickets
} from "./fixtures";

const pack = buildEvidencePack({
  organizationId: 501,
  contract: fixtureContract,
  events: fixtureEvents,
  organizations: fixtureOrganizations,
  policies: fixturePolicies,
  tickets: fixtureTickets
});

describe("evidence exports", () => {
  it("exports breach rows as CSV with stable headers and escaped text", () => {
    const csv = evidencePackToCsv(pack);

    expect(csv.split("\n")[0]).toBe(
      "organization,period,ticket_id,subject,metric,policy,target_minutes,actual_minutes,breach_time,reason"
    );
    expect(csv).toContain("Acme Robotics,May 2026,1002");
    expect(csv).toContain('"Warehouse controller offline during shift change"');
    expect(csv).toContain('"Ticket tags: vip, hardware, field escalation"');
  });

  it("renders printable customer-facing HTML with summary and methodology", () => {
    const html = evidencePackToPrintableHtml(pack);

    expect(html).toContain("<title>Acme Robotics SLA Evidence Pack</title>");
    expect(html).toContain("60% SLA attainment");
    expect(html).toContain("Ticket Metric Events");
    expect(html).toContain("Deleted breach schedules are ignored");
  });
});
