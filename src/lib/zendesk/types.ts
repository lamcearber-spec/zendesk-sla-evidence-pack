export type SlaMetric =
  | "first_reply_time"
  | "next_reply_time"
  | "periodic_update_time"
  | "requester_wait_time"
  | "resolution_time"
  | "reply_time"
  | string;

export type TicketMetricEventType =
  | "activate"
  | "pause"
  | "fulfill"
  | "apply_sla"
  | "apply_group_sla"
  | "breach"
  | "update_status"
  | "measure"
  | string;

export interface SlaPolicy {
  id: number;
  title: string;
  description?: string;
  policy_metrics?: Array<{
    metric: SlaMetric;
    priority?: string;
    target: number;
    business_hours: boolean;
  }>;
}

export interface TicketMetricEvent {
  id: number;
  ticket_id: number;
  metric: SlaMetric;
  instance_id: number;
  type: TicketMetricEventType;
  time: string;
  deleted?: boolean;
  sla?: {
    target: number;
    business_hours: boolean;
    policy?: {
      id: number;
      title: string;
      description?: string;
    };
  };
  status?: {
    business?: number;
    calendar?: number;
    minutes?: number;
    state?: string;
  };
}

export interface TicketSnapshot {
  id: number;
  subject: string;
  organization_id: number | null;
  priority?: string | null;
  status?: string;
  tags: string[];
  url?: string;
}

export interface ZendeskOrganization {
  id: number;
  name: string;
  domain_names?: string[];
}

export interface ContractPeriod {
  start: string;
  end: string;
  label: string;
  customerLogo?: string;
  schedulerDay: number;
}

export interface EvidenceInput {
  organizationId: number;
  contract: ContractPeriod;
  events: TicketMetricEvent[];
  organizations: ZendeskOrganization[];
  policies: SlaPolicy[];
  tickets: TicketSnapshot[];
}

export interface AttainmentMetric {
  metric: SlaMetric;
  label: string;
  total: number;
  met: number;
  breached: number;
  attainmentPct: number;
}

export interface BreachRecord {
  ticketId: number;
  subject: string;
  metric: SlaMetric;
  metricLabel: string;
  policyTitle: string;
  targetMinutes: number;
  actualMinutes: number | null;
  breachTime: string;
  reason: string;
}

export interface EvidencePack {
  generatedAt: string;
  mode: "fixture" | "live";
  organization: ZendeskOrganization;
  contract: ContractPeriod;
  summary: {
    totalTargets: number;
    metTargets: number;
    breachedTargets: number;
    pendingTargets: number;
    attainmentPct: number;
  };
  attainmentByMetric: AttainmentMetric[];
  breaches: BreachRecord[];
  methodology: string[];
  policies: SlaPolicy[];
}
