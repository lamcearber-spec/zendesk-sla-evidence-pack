# Zendesk SLA Evidence Pack

Read-only Zendesk Support marketplace app MVP that generates per-customer SLA attainment and breach evidence packs from Ticket Metric Events.

## Local Development

```powershell
pnpm install
pnpm dev
```

Without Zendesk Global OAuth configuration the app runs in reviewer-safe fixture mode. Live mode uses a server-side Zendesk Global OAuth token only; customers are not asked to paste Zendesk API tokens, local OAuth tokens, passwords, or credentials into the app.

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

Ticket Metric Events follow `next_page` pagination with a 50-page safety cap. `show_many` calls are chunked at Zendesk's 100-id limit. HTTP 429 responses retry with exponential backoff and `Retry-After` support. No write endpoints are implemented.
