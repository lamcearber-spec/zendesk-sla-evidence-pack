import { afterEach, describe, expect, it, vi } from "vitest";
import { ZendeskSupportClient, zendeskConfigFromEnv } from "./client";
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
      oauthToken: "global-oauth-token"
    });

    await client.listSlaPolicies();
    await client.listTicketMetricEvents(1770000000);
    await client.showManyTickets([1, 2]);
    await client.showManyOrganizations([501]);

    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(fetchMock.mock.calls.every(([, init]) => init?.method === "GET")).toBe(true);
    expect(fetchMock.mock.calls.every(([, init]) => new Headers(init?.headers).get("authorization") === "Bearer global-oauth-token")).toBe(true);
  });

  it("ignores customer API token env vars and requires global OAuth for live mode", () => {
    vi.stubEnv("ZENDESK_SUBDOMAIN", "radom-test");
    vi.stubEnv("ZENDESK_EMAIL", "reviewer@example.com");
    vi.stubEnv("ZENDESK_API_TOKEN", "api-token");
    vi.stubEnv("ZENDESK_OAUTH_TOKEN", "");

    expect(zendeskConfigFromEnv()).toBeNull();

    vi.stubEnv("ZENDESK_OAUTH_TOKEN", "global-oauth-token");

    expect(zendeskConfigFromEnv()).toEqual({
      subdomain: "radom-test",
      oauthToken: "global-oauth-token"
    });
  });

  it("paginates Ticket Metric Events and retries 429 responses with backoff", async () => {
    const delays: number[] = [];
    const fetchMock = vi.fn(async (url: string) => {
      if (fetchMock.mock.calls.length === 1) {
        return new Response(JSON.stringify({ error: "rate limited" }), {
          headers: { "content-type": "application/json", "retry-after": "0" },
          status: 429
        });
      }

      if (url.includes("start_time=1770000000")) {
        return jsonResponse({
          ticket_metric_events: [{ id: 1, ticket_id: 1001, metric: "first_reply_time", instance_id: 1, type: "apply_sla", time: "2026-05-01T00:00:00Z" }],
          next_page: "https://radom-test.zendesk.com/api/v2/incremental/ticket_metric_events?start_time=1770000100"
        });
      }

      if (url.includes("start_time=1770000100")) {
        return jsonResponse({
          ticket_metric_events: [{ id: 2, ticket_id: 1001, metric: "first_reply_time", instance_id: 1, type: "breach", time: "2026-05-01T00:30:00Z" }],
          next_page: null
        });
      }

      throw new Error(`Unexpected URL ${url}`);
    });

    const client = new ZendeskSupportClient(
      { subdomain: "radom-test", oauthToken: "global-oauth-token" },
      { fetcher: fetchMock, sleep: async (ms) => { delays.push(ms); } }
    );

    const events = await client.listTicketMetricEvents(1770000000);

    expect(events.map((event) => event.id)).toEqual([1, 2]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(delays).toEqual([0]);
  });

  it("chunks show_many ticket and organization lookups into Zendesk's 100-id limit", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes("/tickets/show_many")) {
        const ids = new URL(url).searchParams.get("ids")?.split(",").map(Number) ?? [];
        return jsonResponse({ tickets: ids.map((id) => ({ id, subject: `Ticket ${id}` })) });
      }

      if (url.includes("/organizations/show_many")) {
        const ids = new URL(url).searchParams.get("ids")?.split(",").map(Number) ?? [];
        return jsonResponse({ organizations: ids.map((id) => ({ id, name: `Organization ${id}` })) });
      }

      throw new Error(`Unexpected URL ${url}`);
    });
    const client = new ZendeskSupportClient(
      { subdomain: "radom-test", oauthToken: "global-oauth-token" },
      { fetcher: fetchMock }
    );

    const tickets = await client.showManyTickets(Array.from({ length: 101 }, (_, index) => index + 1));
    const organizations = await client.showManyOrganizations(Array.from({ length: 101 }, (_, index) => index + 501));

    expect(tickets).toHaveLength(101);
    expect(organizations).toHaveLength(101);
    expect(fetchMock).toHaveBeenCalledTimes(4);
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
