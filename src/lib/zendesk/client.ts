import type { SlaPolicy, TicketMetricEvent, TicketSnapshot, ZendeskOrganization } from "./types";

export interface ZendeskClientConfig {
  subdomain: string;
  oauthToken: string;
}

export interface ZendeskClientOptions {
  fetcher?: (input: string, init?: RequestInit) => Promise<Response>;
  sleep?: (ms: number) => Promise<void>;
  maxRetries?: number;
  retryBaseDelayMs?: number;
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
  private readonly fetcher: (input: string, init?: RequestInit) => Promise<Response>;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly maxRetries: number;
  private readonly retryBaseDelayMs: number;

  constructor(config: ZendeskClientConfig, options: ZendeskClientOptions = {}) {
    const subdomain = config.subdomain.trim().replace(/^https?:\/\//, "").replace(/\.zendesk\.com\/?$/, "");
    this.baseUrl = `https://${subdomain}.zendesk.com`;
    this.headers = {
      accept: "application/json",
      "content-type": "application/json",
      authorization: authorizationHeader(config)
    };
    this.fetcher = options.fetcher ?? fetch;
    this.sleep = options.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
    this.maxRetries = options.maxRetries ?? 3;
    this.retryBaseDelayMs = options.retryBaseDelayMs ?? 1000;
  }

  async listSlaPolicies(): Promise<SlaPolicy[]> {
    const payload = await this.get<ZendeskSlaPolicyResponse>("/api/v2/slas/policies");
    return payload.sla_policies ?? (payload.sla_policy ? [payload.sla_policy] : []);
  }

  async listTicketMetricEvents(startTime: number): Promise<TicketMetricEvent[]> {
    const params = new URLSearchParams({ start_time: String(startTime) });
    let path: string | null = `/api/v2/incremental/ticket_metric_events?${params}`;
    const events: TicketMetricEvent[] = [];
    let pageCount = 0;

    while (path) {
      pageCount += 1;
      if (pageCount > 50) {
        throw new Error("Zendesk Ticket Metric Events pagination exceeded 50 pages.");
      }

      const payload: ZendeskMetricEventsResponse = await this.get<ZendeskMetricEventsResponse>(path);
      events.push(...(payload.ticket_metric_events ?? []));
      path = payload.next_page ? this.pathFromUrl(payload.next_page) : null;
    }

    return events;
  }

  async showManyTickets(ids: number[]): Promise<TicketSnapshot[]> {
    if (ids.length === 0) {
      return [];
    }

    const payloads = await Promise.all(chunkIds(ids).map((chunk) => {
      const params = new URLSearchParams({
        ids: chunk.join(",")
      });
      return this.get<ZendeskTicketResponse>(`/api/v2/tickets/show_many?${params}`);
    }));

    return payloads.flatMap((payload) => payload.tickets ?? []).map((ticket) => ({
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

    const payloads = await Promise.all(chunkIds(ids).map((chunk) => {
      const params = new URLSearchParams({
        ids: chunk.join(",")
      });
      return this.get<ZendeskOrganizationsResponse>(`/api/v2/organizations/show_many?${params}`);
    }));

    return payloads.flatMap((payload) => payload.organizations ?? []);
  }

  private pathFromUrl(nextPage: string): string {
    const url = new URL(nextPage, this.baseUrl);
    if (url.origin !== this.baseUrl) {
      throw new Error("Zendesk pagination returned an unexpected host.");
    }

    return `${url.pathname}${url.search}`;
  }

  private async get<T>(path: string, attempt = 0): Promise<T> {
    const response = await this.fetcher(`${this.baseUrl}${path}`, {
      method: "GET",
      headers: this.headers
    });

    if (response.status === 429 && attempt < this.maxRetries) {
      await this.sleep(retryDelayMs(response, attempt, this.retryBaseDelayMs));
      return this.get<T>(path, attempt + 1);
    }

    if (!response.ok) {
      throw new Error(`Zendesk GET ${path} failed with ${response.status}`);
    }

    return (await response.json()) as T;
  }
}

export function zendeskConfigFromEnv(): ZendeskClientConfig | null {
  const subdomain = process.env.ZENDESK_SUBDOMAIN?.trim();
  const oauthToken = process.env.ZENDESK_OAUTH_TOKEN?.trim();

  if (!subdomain || !oauthToken) {
    return null;
  }

  return { subdomain, oauthToken };
}

function authorizationHeader(config: ZendeskClientConfig): string {
  return `Bearer ${config.oauthToken}`;
}

function retryDelayMs(response: Response, attempt: number, baseDelayMs: number): number {
  const retryAfter = response.headers.get("retry-after");
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds)) {
      return Math.max(0, seconds * 1000);
    }

    const retryDate = Date.parse(retryAfter);
    if (Number.isFinite(retryDate)) {
      return Math.max(0, retryDate - Date.now());
    }
  }

  return baseDelayMs * 2 ** attempt;
}

function chunkIds(ids: number[], size = 100): number[][] {
  const chunks: number[][] = [];
  for (let index = 0; index < ids.length; index += size) {
    chunks.push(ids.slice(index, index + size));
  }

  return chunks;
}
