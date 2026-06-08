import { afterEach, describe, expect, it, vi } from "vitest";
import { ZendeskSupportClient } from "./client";
import { buildSlaReport } from "./report";

describe("ZendeskSupportClient", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("uses only GET requests for the read-only Zendesk API boundary", async () => {
    const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => {
      if (url.includes("/slas/policies")) {
        return jsonResponse({ sla_policies: [] });
      }

      if (url.includes("/incremental/ticket_metric_events")) {
        return jsonResponse({ ticket_metric_events: [], end_time: 1770000000, next_page: null });
      }

      if (url.includes("/tickets/show_many")) {
        return jsonResponse({ tickets: [] });
      }

      if (url.includes("/organizations/show_many")) {
        return jsonResponse({ organizations: [] });
      }

      throw new Error(`Unexpected URL ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const client = new ZendeskSupportClient({
      subdomain: "radom-test",
      email: "reviewer@example.com",
      apiToken: "token"
    });

    await client.listSlaPolicies();
    await client.listTicketMetricEvents(1770000000);
    await client.showManyTickets([1, 2]);
    await client.showManyOrganizations([501]);

    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(fetchMock.mock.calls.every(([, init]) => init?.method === "GET")).toBe(true);
  });

  it("builds a fixture report when Zendesk credentials are not configured", async () => {
    vi.stubEnv("ZENDESK_SUBDOMAIN", "");
    vi.stubEnv("ZENDESK_EMAIL", "");
    vi.stubEnv("ZENDESK_API_TOKEN", "");

    const report = await buildSlaReport({ organizationId: 501 });

    expect(report.mode).toBe("fixture");
    expect(report.organization.name).toBe("Acme Robotics");
  });
});

function jsonResponse(payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    headers: {
      "content-type": "application/json"
    },
    status: 200
  });
}
