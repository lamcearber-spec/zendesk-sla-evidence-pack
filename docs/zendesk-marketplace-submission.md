# Zendesk Marketplace Submission

## App

- Name: SLA Evidence Pack
- Marketplace: Zendesk Marketplace, Support app
- Distribution: public marketplace listing
- Billing: Zendesk native billing, flat per-account
- Support: support@konverter-pro.de

## Short Description

Customer-ready SLA attainment and dated breach evidence packs for Zendesk Support.

## Long Description

SLA Evidence Pack helps B2B support teams turn Zendesk SLA data into customer-ready monthly proof. The app reads SLA policies, Ticket Metric Events, tickets, and organizations to generate per-customer attainment percentages, an explainable metric table, a dated breach appendix, and CSV/printable report exports.

The app is intentionally read-only. It does not create, update, delete, or modify tickets, policies, organizations, users, comments, or automations. It does not read ticket comment bodies. The value is the opinionated evidence layer: breach timestamps, applied targets, fulfillment minutes, and organization joins packaged into a report a CSM or support operations analyst can send to a customer.

Live API access is performed server-side with the app's Zendesk Global OAuth client. Customers are not asked to paste Zendesk API tokens, local OAuth tokens, passwords, or credentials into the app.

## Keywords

SLA report, SLA evidence, breach report, SLA attainment, customer SLA, per-customer report, Zendesk Explore, Ticket Metric Events, support operations, QBR

## Read-Only API Usage

Verified against current Zendesk developer documentation:

- Ticket Metric Events: `GET /api/v2/incremental/ticket_metric_events`
- SLA Policies: `GET /api/v2/slas/policies`
- Tickets join: `GET /api/v2/tickets/show_many?ids=...`
- Organizations join: `GET /api/v2/organizations/show_many?ids=...`

No write endpoints are implemented or requested.

Implementation details for review:

- Ticket Metric Events follow Zendesk `next_page` pagination with a 50-page safety cap.
- Ticket and organization joins are chunked into `show_many` calls of at most 100 IDs.
- HTTP 429 responses retry with exponential backoff and respect `Retry-After`.

## Reviewer Notes

The hosted dashboard renders fixture mode before Zendesk Global OAuth is configured, so reviewers can inspect the report immediately. The Zendesk Support app shell embeds the hosted dashboard from the nav bar. Live mode is activated only when the server-side Global OAuth configuration is present.

The report methodology is visible in the app and in the printable report so customers can reconcile the numbers back to Zendesk Explore:

1. Count applied SLA targets from `apply_sla` Ticket Metric Events.
2. Count confirmed breaches from `breach` Ticket Metric Events.
3. Ignore deleted breach schedules because Zendesk records breach schedules before confirmation.
4. Use `update_status` or `fulfill` events for actual minutes.
5. Join ticket IDs back to organization IDs through read-only ticket snapshots.

## Pricing

- Starter: $49/month for customer-org reports and branded CSV/PDF exports.
- Pro: $99/month for unlimited organizations and monthly auto-generation.
- Scale: $149/month for multi-brand reporting, API access, and white-label exports.

All tiers use Zendesk native billing and a 14-day trial.
