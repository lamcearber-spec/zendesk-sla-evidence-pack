# Zendesk SLA Evidence Pack

Read-only Zendesk Support marketplace app MVP that generates per-customer SLA attainment and breach evidence packs from Ticket Metric Events.

## Local Development

```powershell
pnpm install
pnpm dev
```

Without Zendesk credentials the app runs in reviewer-safe fixture mode. To test against a Zendesk sandbox, set `ZENDESK_SUBDOMAIN`, `ZENDESK_EMAIL`, and `ZENDESK_API_TOKEN`, or use `ZENDESK_OAUTH_TOKEN`.

## Verification

```powershell
pnpm test
pnpm typecheck
pnpm build
```

## Read-Only API Boundary

- `GET /api/v2/slas/policies`
- `GET /api/v2/incremental/ticket_metric_events`
- `GET /api/v2/tickets/show_many?ids=...`
- `GET /api/v2/organizations/show_many?ids=...`

No write endpoints are implemented.
