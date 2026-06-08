import type { SlaPolicy, TicketMetricEvent, TicketSnapshot, ZendeskOrganization } from "./types";

export interface ZendeskClientConfig {
  subdomain: string;
  email?: string;
  apiToken?: string;
  oauthToken?: string;
}

interface ZendeskTicketResponse {
  tickets?: Array<{
    id: number;
    subject?: string;
    organization_id?: number | null;
    priority?: string | null;
    status?: string;
    tags?: string[];
    url?: string;
  }>;
}

interface ZendeskOrganizationsResponse {
  organizations?: ZendeskOrganization[];
}

interface ZendeskSlaPolicyResponse {
  sla_policies?: SlaPolicy[];
  sla_policy?: SlaPolicy;
}

interface ZendeskMetricEventsResponse {
  ticket_metric_events?: TicketMetricEvent[];
  end_time?: number;
  next_page?: string | null;
}

export class ZendeskSupportClient {
  private readonly baseUrl: string;
  private readonly headers: HeadersInit;

  constructor(config: ZendeskClientConfig) {
    const subdomain = config.subdomain.trim().replace(/^https?:\/\//, "").replace(/\.zendesk\.com\/?$/, "");
    this.baseUrl = `https://${subdomain}.zendesk.com`;
    this.headers = {
      accept: "application/json",
      "content-type": "application/json",
      authorization: authorizationHeader(config)
    };
  }

  async listSlaPolicies(): Promise<SlaPolicy[]> {
    const payload = await this.get<ZendeskSlaPolicyResponse>("/api/v2/slas/policies");
    return payload.sla_policies ?? (payload.sla_policy ? [payload.sla_policy] : []);
  }

  async listTicketMetricEvents(startTime: number): Promise<TicketMetricEvent[]> {
    const params = new URLSearchParams({ start_time: String(startTime) });
    const payload = await this.get<ZendeskMetricEventsResponse>(`/api/v2/incremental/ticket_metric_events?${params}`);
    return payload.ticket_metric_events ?? [];
  }

  async showManyTickets(ids: number[]): Promise<TicketSnapshot[]> {
    if (ids.length === 0) {
      return [];
    }

    const params = new URLSearchParams({
      ids: ids.slice(0, 100).join(",")
    });
    const payload = await this.get<ZendeskTicketResponse>(`/api/v2/tickets/show_many?${params}`);

    return (payload.tickets ?? []).map((ticket) => ({
      id: ticket.id,
      subject: ticket.subject ?? `Ticket ${ticket.id}`,
      organization_id: ticket.organization_id ?? null,
      priority: ticket.priority ?? null,
      status: ticket.status,
      tags: ticket.tags ?? [],
      url: ticket.url
    }));
  }

  async showManyOrganizations(ids: number[]): Promise<ZendeskOrganization[]> {
    if (ids.length === 0) {
      return [];
    }

    const params = new URLSearchParams({
      ids: ids.slice(0, 100).join(",")
    });
    const payload = await this.get<ZendeskOrganizationsResponse>(`/api/v2/organizations/show_many?${params}`);
    return payload.organizations ?? [];
  }

  private async get<T>(path: string): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: "GET",
      headers: this.headers
    });

    if (!response.ok) {
      throw new Error(`Zendesk GET ${path} failed with ${response.status}`);
    }

    return (await response.json()) as T;
  }
}

export function zendeskConfigFromEnv(): ZendeskClientConfig | null {
  const subdomain = process.env.ZENDESK_SUBDOMAIN?.trim();
  const oauthToken = process.env.ZENDESK_OAUTH_TOKEN?.trim();
  const email = process.env.ZENDESK_EMAIL?.trim();
  const apiToken = process.env.ZENDESK_API_TOKEN?.trim();

  if (!subdomain) {
    return null;
  }

  if (oauthToken) {
    return { subdomain, oauthToken };
  }

  if (email && apiToken) {
    return { subdomain, email, apiToken };
  }

  return null;
}

function authorizationHeader(config: ZendeskClientConfig): string {
  if (config.oauthToken) {
    return `Bearer ${config.oauthToken}`;
  }

  if (!config.email || !config.apiToken) {
    throw new Error("Zendesk email/API token or OAuth token is required");
  }

  return `Basic ${Buffer.from(`${config.email}/token:${config.apiToken}`).toString("base64")}`;
}
