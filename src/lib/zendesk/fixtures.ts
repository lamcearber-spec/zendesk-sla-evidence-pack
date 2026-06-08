import type { ContractPeriod, SlaPolicy, TicketMetricEvent, TicketSnapshot, ZendeskOrganization } from "./types";

export const fixtureContract: ContractPeriod = {
  start: "2026-05-01T00:00:00Z",
  end: "2026-06-01T00:00:00Z",
  label: "May 2026",
  customerLogo: "Acme Robotics",
  schedulerDay: 2
};

export const fixtureOrganizations: ZendeskOrganization[] = [
  {
    id: 501,
    name: "Acme Robotics",
    domain_names: ["acme.example"]
  },
  {
    id: 502,
    name: "Northwind Health",
    domain_names: ["northwind.example"]
  }
];

export const fixturePolicies: SlaPolicy[] = [
  {
    id: 77,
    title: "Enterprise Response SLA",
    description: "B2B enterprise customers with customer-ready monthly SLA reporting.",
    policy_metrics: [
      { metric: "first_reply_time", priority: "high", target: 30, business_hours: true },
      { metric: "next_reply_time", priority: "high", target: 60, business_hours: true },
      { metric: "requester_wait_time", priority: "high", target: 240, business_hours: true }
    ]
  },
  {
    id: 88,
    title: "Healthcare Priority SLA",
    description: "Customer-specific healthcare contract response targets.",
    policy_metrics: [
      { metric: "first_reply_time", priority: "normal", target: 30, business_hours: true },
      { metric: "requester_wait_time", priority: "normal", target: 120, business_hours: true }
    ]
  }
];

export const fixtureTickets: TicketSnapshot[] = [
  {
    id: 1001,
    subject: "Robot fleet telemetry delayed",
    organization_id: 501,
    priority: "high",
    status: "solved",
    tags: ["enterprise", "telemetry"]
  },
  {
    id: 1002,
    subject: "Warehouse controller offline during shift change",
    organization_id: 501,
    priority: "high",
    status: "solved",
    tags: ["vip", "hardware", "field_escalation"]
  },
  {
    id: 1003,
    subject: "Invoice API timeout blocking procurement",
    organization_id: 501,
    priority: "high",
    status: "closed",
    tags: ["procurement", "api", "waiting_on_engineering"]
  },
  {
    id: 2001,
    subject: "Clinical portal welcome email delayed",
    organization_id: 502,
    priority: "normal",
    status: "solved",
    tags: ["healthcare", "onboarding"]
  },
  {
    id: 2002,
    subject: "Appointment export follow-up",
    organization_id: 502,
    priority: "normal",
    status: "closed",
    tags: ["healthcare", "exports"]
  }
];

export const fixtureEvents: TicketMetricEvent[] = [
  apply(1, 1001, "first_reply_time", 1, "2026-05-04T08:00:00Z", 30, 77),
  fulfilled(2, 1001, "first_reply_time", 1, "2026-05-04T08:18:00Z", 18),
  apply(3, 1001, "next_reply_time", 1, "2026-05-04T10:00:00Z", 60, 77),
  fulfilled(4, 1001, "next_reply_time", 1, "2026-05-04T10:42:00Z", 42),
  apply(5, 1002, "first_reply_time", 1, "2026-05-07T09:00:00Z", 30, 77),
  breach(6, 1002, "first_reply_time", 1, "2026-05-07T09:30:00Z"),
  fulfilled(7, 1002, "first_reply_time", 1, "2026-05-07T09:45:00Z", 45),
  apply(8, 1002, "requester_wait_time", 1, "2026-05-07T09:00:00Z", 240, 77),
  fulfilled(9, 1002, "requester_wait_time", 1, "2026-05-07T12:20:00Z", 200),
  apply(10, 1003, "requester_wait_time", 1, "2026-05-12T13:00:00Z", 120, 77),
  breach(11, 1003, "requester_wait_time", 1, "2026-05-12T15:00:00Z"),
  fulfilled(12, 1003, "requester_wait_time", 1, "2026-05-12T15:25:00Z", 145),
  apply(13, 2001, "first_reply_time", 1, "2026-05-06T08:00:00Z", 30, 88),
  breach(14, 2001, "first_reply_time", 1, "2026-05-06T08:30:00Z", true),
  fulfilled(15, 2001, "first_reply_time", 1, "2026-05-06T08:25:00Z", 25),
  apply(16, 2002, "requester_wait_time", 1, "2026-05-10T10:00:00Z", 120, 88),
  fulfilled(17, 2002, "requester_wait_time", 1, "2026-05-10T11:35:00Z", 95)
];

function apply(
  id: number,
  ticketId: number,
  metric: string,
  instanceId: number,
  time: string,
  target: number,
  policyId: number
): TicketMetricEvent {
  const policy = fixturePolicies.find((item) => item.id === policyId);

  return {
    id,
    ticket_id: ticketId,
    metric,
    instance_id: instanceId,
    type: "apply_sla",
    time,
    sla: {
      target,
      business_hours: true,
      policy: policy
        ? {
            id: policy.id,
            title: policy.title,
            description: policy.description
          }
        : undefined
    }
  };
}

function breach(
  id: number,
  ticketId: number,
  metric: string,
  instanceId: number,
  time: string,
  deleted = false
): TicketMetricEvent {
  return {
    id,
    ticket_id: ticketId,
    metric,
    instance_id: instanceId,
    type: "breach",
    time,
    deleted
  };
}

function fulfilled(
  id: number,
  ticketId: number,
  metric: string,
  instanceId: number,
  time: string,
  businessMinutes: number
): TicketMetricEvent {
  return {
    id,
    ticket_id: ticketId,
    metric,
    instance_id: instanceId,
    type: "update_status",
    time,
    status: {
      business: businessMinutes,
      calendar: businessMinutes,
      state: "fulfilled"
    }
  };
}
