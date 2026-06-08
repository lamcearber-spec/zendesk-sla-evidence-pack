import { describe, expect, it } from "vitest";
import { buildEvidencePack } from "./evidence";
import {
  fixtureContract,
  fixtureEvents,
  fixtureOrganizations,
  fixturePolicies,
  fixtureTickets
} from "./fixtures";

describe("buildEvidencePack", () => {
  it("computes per-organization attainment and breach appendix from ticket metric events", () => {
    const pack = buildEvidencePack({
      organizationId: 501,
      contract: fixtureContract,
      events: fixtureEvents,
      organizations: fixtureOrganizations,
      policies: fixturePolicies,
      tickets: fixtureTickets
    });

    expect(pack.organization.name).toBe("Acme Robotics");
    expect(pack.summary.totalTargets).toBe(5);
    expect(pack.summary.metTargets).toBe(3);
    expect(pack.summary.breachedTargets).toBe(2);
    expect(pack.summary.attainmentPct).toBe(60);
    expect(pack.breaches.map((breach) => breach.ticketId)).toEqual([1002, 1003]);
    expect(pack.attainmentByMetric).toEqual([
      {
        metric: "first_reply_time",
        label: "First reply",
        total: 2,
        met: 1,
        breached: 1,
        attainmentPct: 50
      },
      {
        metric: "next_reply_time",
        label: "Next reply",
        total: 1,
        met: 1,
        breached: 0,
        attainmentPct: 100
      },
      {
        metric: "requester_wait_time",
        label: "Requester wait",
        total: 2,
        met: 1,
        breached: 1,
        attainmentPct: 50
      }
    ]);
  });

  it("ignores deleted breach events because Zendesk records breach schedules before breach confirmation", () => {
    const pack = buildEvidencePack({
      organizationId: 502,
      contract: fixtureContract,
      events: fixtureEvents,
      organizations: fixtureOrganizations,
      policies: fixturePolicies,
      tickets: fixtureTickets
    });

    expect(pack.organization.name).toBe("Northwind Health");
    expect(pack.summary.totalTargets).toBe(2);
    expect(pack.summary.breachedTargets).toBe(0);
    expect(pack.summary.attainmentPct).toBe(100);
    expect(pack.breaches).toHaveLength(0);
  });

  it("throws a clear error when the organization is not available in the read-only dataset", () => {
    expect(() =>
      buildEvidencePack({
        organizationId: 999,
        contract: fixtureContract,
        events: fixtureEvents,
        organizations: fixtureOrganizations,
        policies: fixturePolicies,
        tickets: fixtureTickets
      })
    ).toThrow("Organization 999 was not found");
  });
});
