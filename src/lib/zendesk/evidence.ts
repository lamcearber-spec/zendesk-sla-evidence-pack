import type {
  AttainmentMetric,
  BreachRecord,
  EvidenceInput,
  EvidencePack,
  SlaMetric,
  TicketMetricEvent,
  TicketSnapshot
} from "./types";

const METRIC_LABELS: Record<string, string> = {
  first_reply_time: "First reply",
  next_reply_time: "Next reply",
  periodic_update_time: "Periodic update",
  requester_wait_time: "Requester wait",
  resolution_time: "Resolution",
  reply_time: "Reply"
};

const METRIC_ORDER = ["first_reply_time", "next_reply_time", "periodic_update_time", "requester_wait_time", "resolution_time", "reply_time"];

export function buildEvidencePack(input: EvidenceInput): EvidencePack {
  const organization = input.organizations.find((item) => item.id === input.organizationId);
  if (!organization) {
    throw new Error(`Organization ${input.organizationId} was not found`);
  }

  const periodStart = new Date(input.contract.start).getTime();
  const periodEnd = new Date(input.contract.end).getTime();
  const ticketsById = new Map(input.tickets.map((ticket) => [ticket.id, ticket]));
  const orgTicketIds = new Set(
    input.tickets.filter((ticket) => ticket.organization_id === input.organizationId).map((ticket) => ticket.id)
  );
  const periodEvents = input.events
    .filter((event) => orgTicketIds.has(event.ticket_id))
    .filter((event) => isInPeriod(event.time, periodStart, periodEnd))
    .sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());

  const groups = groupEvents(periodEvents);
  const targets = [...groups.values()]
    .map((events) => summarizeTarget(events, ticketsById.get(events[0].ticket_id)))
    .filter((target): target is TargetSummary => target !== null);

  const attainmentByMetric = summarizeMetrics(targets);
  const breaches = targets.filter((target) => target.breached).map((target) => target.breach);
  const metTargets = targets.filter((target) => target.met).length;
  const breachedTargets = breaches.length;
  const totalTargets = targets.length;
  const pendingTargets = totalTargets - metTargets - breachedTargets;

  return {
    generatedAt: new Date().toISOString(),
    mode: "fixture",
    organization,
    contract: input.contract,
    summary: {
      totalTargets,
      metTargets,
      breachedTargets,
      pendingTargets,
      attainmentPct: percentage(metTargets, totalTargets)
    },
    attainmentByMetric,
    breaches,
    methodology: [
      "Targets are counted from Zendesk Ticket Metric Events with type apply_sla inside the selected contract period.",
      "Breaches are counted from Ticket Metric Events with type breach; deleted breach schedules are ignored.",
      "Fulfillment minutes come from update_status or fulfill events and use business-hour minutes when the SLA target is measured in business hours.",
      "Ticket organization is resolved from read-only ticket snapshots so the report can reconcile back to Zendesk Explore SLA dashboards."
    ],
    policies: input.policies
  };
}

export function metricLabel(metric: SlaMetric): string {
  return METRIC_LABELS[metric] ?? titleize(metric);
}

interface TargetSummary {
  metric: SlaMetric;
  met: boolean;
  breached: boolean;
  breach: BreachRecord;
}

function summarizeTarget(events: TicketMetricEvent[], ticket: TicketSnapshot | undefined): TargetSummary | null {
  const applyEvent = [...events].reverse().find((event) => event.type === "apply_sla" && event.sla);
  if (!applyEvent?.sla || !ticket) {
    return null;
  }

  const breachEvent = events.find((event) => event.type === "breach" && event.deleted !== true);
  const fulfillmentEvent = [...events].reverse().find((event) => event.type === "update_status" || event.type === "fulfill");
  const actualMinutes = fulfillmentEvent ? actualMinutesFor(fulfillmentEvent, applyEvent.sla.business_hours) : null;
  const breached = Boolean(breachEvent);
  const met = !breached && actualMinutes !== null && actualMinutes <= applyEvent.sla.target;
  const metric = applyEvent.metric;
  const policyTitle = applyEvent.sla.policy?.title ?? "Zendesk SLA policy";

  return {
    metric,
    met,
    breached,
    breach: {
      ticketId: ticket.id,
      subject: ticket.subject,
      metric,
      metricLabel: metricLabel(metric),
      policyTitle,
      targetMinutes: applyEvent.sla.target,
      actualMinutes,
      breachTime: breachEvent?.time ?? "",
      reason: reasonForTicket(ticket)
    }
  };
}

function summarizeMetrics(targets: TargetSummary[]): AttainmentMetric[] {
  const metricNames = [...new Set(targets.map((target) => target.metric))].sort(compareMetrics);

  return metricNames.map((metric) => {
    const metricTargets = targets.filter((target) => target.metric === metric);
    const met = metricTargets.filter((target) => target.met).length;
    const breached = metricTargets.filter((target) => target.breached).length;

    return {
      metric,
      label: metricLabel(metric),
      total: metricTargets.length,
      met,
      breached,
      attainmentPct: percentage(met, metricTargets.length)
    };
  });
}

function groupEvents(events: TicketMetricEvent[]): Map<string, TicketMetricEvent[]> {
  const groups = new Map<string, TicketMetricEvent[]>();

  for (const event of events) {
    const key = `${event.ticket_id}:${event.metric}:${event.instance_id}`;
    const existing = groups.get(key) ?? [];
    existing.push(event);
    groups.set(key, existing);
  }

  return groups;
}

function actualMinutesFor(event: TicketMetricEvent, businessHours: boolean): number | null {
  if (!event.status) {
    return null;
  }

  if (typeof event.status.minutes === "number") {
    return event.status.minutes;
  }

  if (businessHours && typeof event.status.business === "number") {
    return event.status.business;
  }

  if (typeof event.status.calendar === "number") {
    return event.status.calendar;
  }

  return null;
}

function reasonForTicket(ticket: TicketSnapshot): string {
  if (ticket.tags.length === 0) {
    return "No tags available in read-only ticket snapshot";
  }

  const cleanTags = ticket.tags.map((tag) => tag.replace(/_/g, " "));
  return `Ticket tags: ${cleanTags.join(", ")}`;
}

function percentage(numerator: number, denominator: number): number {
  if (denominator === 0) {
    return 0;
  }

  return Math.round((numerator / denominator) * 100);
}

function compareMetrics(a: SlaMetric, b: SlaMetric): number {
  const indexA = METRIC_ORDER.indexOf(a);
  const indexB = METRIC_ORDER.indexOf(b);

  if (indexA !== -1 || indexB !== -1) {
    return (indexA === -1 ? Number.MAX_SAFE_INTEGER : indexA) - (indexB === -1 ? Number.MAX_SAFE_INTEGER : indexB);
  }

  return a.localeCompare(b);
}

function isInPeriod(time: string, periodStart: number, periodEnd: number): boolean {
  const timestamp = new Date(time).getTime();
  return timestamp >= periodStart && timestamp < periodEnd;
}

function titleize(value: string): string {
  return value
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
