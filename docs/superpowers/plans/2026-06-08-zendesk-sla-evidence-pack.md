# Zendesk SLA Evidence Pack Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a read-only Zendesk Support marketplace app MVP that generates per-customer SLA attainment and breach evidence packs.

**Architecture:** A Next.js App Router app renders a fixture-backed dashboard by default and isolates live Zendesk access behind read-only client functions. The core evidence engine is pure TypeScript so attainment, breach handling, CSV export, and period math are testable without Zendesk credentials.

**Tech Stack:** Next.js, React, TypeScript, Vitest, lucide-react, Vercel deployment.

---

## File Map

- `src/lib/zendesk/types.ts`: shared Zendesk/event/report types.
- `src/lib/zendesk/fixtures.ts`: reviewer-safe fixture policies, organizations, tickets, metric events, and app configuration.
- `src/lib/zendesk/evidence.ts`: pure aggregation engine for org-period evidence packs.
- `src/lib/zendesk/export.ts`: CSV and printable HTML evidence-pack export helpers.
- `src/lib/zendesk/client.ts`: read-only Zendesk REST client boundary for SLA policies, ticket metric events, tickets, and organizations.
- `src/lib/zendesk/report.ts`: chooses fixture mode or live read-only mode and builds the report.
- `src/components/SlaEvidenceDashboard.tsx`: operational dashboard UI.
- `src/app/page.tsx`: main dashboard route.
- `src/app/api/report/route.ts`: JSON report endpoint.
- `src/app/api/report/csv/route.ts`: CSV export endpoint.
- `src/app/api/report/pdf/route.ts`: printable HTML/PDF handoff endpoint.
- `src/app/privacy/page.tsx`, `src/app/terms/page.tsx`, `src/app/support/page.tsx`, `src/app/pricing/page.tsx`: marketplace support pages.
- `zendesk_app/manifest.json`, `zendesk_app/assets/iframe.html`: Zendesk Support app package shell that embeds the hosted dashboard.
- `docs/zendesk-marketplace-submission.md`: listing copy, scopes, reviewer notes, and billing posture.

### Task 1: Scaffold Project

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `next.config.ts`
- Create: `vitest.config.ts`
- Create: `src/test/setup.ts`
- Create: `src/app/layout.tsx`
- Create: `src/app/globals.css`

- [ ] Create a minimal Next.js App Router project with scripts for `dev`, `build`, `test`, and `typecheck`.
- [ ] Install dependencies with `pnpm install`.
- [ ] Run `pnpm test` and expect no tests yet or a passing empty suite once tests are added.

### Task 2: Evidence Engine TDD

**Files:**
- Create: `src/lib/zendesk/types.ts`
- Create: `src/lib/zendesk/fixtures.ts`
- Create: `src/lib/zendesk/evidence.test.ts`
- Create: `src/lib/zendesk/evidence.ts`

- [ ] Write failing tests that prove breach events reduce attainment and deleted breach events are ignored.
- [ ] Implement grouping by `ticket_id + metric + instance_id`, latest `apply_sla`, breach detection, actual-minute extraction, org/period filtering, and summary totals.
- [ ] Run `pnpm test src/lib/zendesk/evidence.test.ts`.

### Task 3: Export TDD

**Files:**
- Create: `src/lib/zendesk/export.test.ts`
- Create: `src/lib/zendesk/export.ts`

- [ ] Write failing tests for CSV headers, escaped fields, and methodology text in printable HTML.
- [ ] Implement CSV and printable HTML generation.
- [ ] Run `pnpm test src/lib/zendesk/export.test.ts`.

### Task 4: Read-Only Zendesk Boundary

**Files:**
- Create: `src/lib/zendesk/client.test.ts`
- Create: `src/lib/zendesk/client.ts`
- Create: `src/lib/zendesk/report.ts`

- [ ] Write failing tests that the client only uses GET endpoints and that missing env falls back to fixtures.
- [ ] Implement GET-only fetch helpers for `/api/v2/slas/policies`, `/api/v2/incremental/ticket_metric_events`, `/api/v2/tickets/show_many`, and `/api/v2/organizations/show_many`.
- [ ] Implement fixture/live report builder.

### Task 5: UI And Routes

**Files:**
- Create: `src/components/SlaEvidenceDashboard.tsx`
- Create: `src/components/SlaEvidenceDashboard.test.tsx`
- Create: `src/app/page.tsx`
- Create: `src/app/api/report/route.ts`
- Create: `src/app/api/report/csv/route.ts`
- Create: `src/app/api/report/pdf/route.ts`

- [ ] Write component tests for headline, attainment table, breach appendix, and export links.
- [ ] Implement the dashboard with dense operational layout, methodology, scheduler preview, and read-only posture.
- [ ] Implement JSON, CSV, and printable HTML routes.

### Task 6: Marketplace Pages And Zendesk Shell

**Files:**
- Create: `src/app/privacy/page.tsx`
- Create: `src/app/terms/page.tsx`
- Create: `src/app/support/page.tsx`
- Create: `src/app/pricing/page.tsx`
- Create: `zendesk_app/manifest.json`
- Create: `zendesk_app/assets/iframe.html`
- Create: `docs/zendesk-marketplace-submission.md`

- [ ] Add public policy/support/pricing pages.
- [ ] Add Zendesk app manifest shell with read-only positioning.
- [ ] Add marketplace listing copy and reviewer instructions.

### Task 7: Verification And Release

**Files:**
- Modify: all created files as needed.

- [ ] Run `pnpm test`.
- [ ] Run `pnpm typecheck`.
- [ ] Run `pnpm build`.
- [ ] Initialize git, commit, create/push GitHub repo if possible.
- [ ] Deploy to Vercel if possible.
- [ ] Run `git status --short` and leave the worktree clean.

