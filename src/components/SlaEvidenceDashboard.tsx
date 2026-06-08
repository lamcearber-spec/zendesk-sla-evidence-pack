import { CalendarClock, Download, FileText, ShieldCheck } from "lucide-react";
import type { EvidencePack } from "@/lib/zendesk/types";

export function SlaEvidenceDashboard({ pack }: { pack: EvidencePack }) {
  const reportParams = `organizationId=${pack.organization.id}`;

  return (
    <div className="page-shell">
      <header className="topbar">
        <div className="brand-mark">
          <span>SLA</span>
          <span>
            <strong>SLA Evidence Pack</strong>
            <small>Zendesk Support · read-only</small>
          </span>
        </div>
        <span className="status-pill">
          <span className="status-dot" />
          {pack.mode === "fixture" ? "Reviewer fixture mode" : "Live Zendesk read mode"}
        </span>
      </header>

      <main className="content">
        <section className="hero-band">
          <div className="intro-copy">
            <h1>{pack.organization.name} SLA Evidence Pack</h1>
            <p>
              Customer-ready SLA attainment, breach appendix, and methodology from Zendesk Ticket Metric
              Events. The app only reads policies, ticket metric events, tickets, and organizations.
            </p>
            <div className="action-row">
              <a className="button-link" href={`/api/report/csv?${reportParams}`}>
                <Download aria-hidden="true" size={17} />
                Download CSV
              </a>
              <a className="button-link secondary" href={`/api/report/pdf?${reportParams}`}>
                <FileText aria-hidden="true" size={17} />
                Printable report
              </a>
            </div>
          </div>

          <aside className="panel review-panel" aria-label="Report controls">
            <h2>Review window</h2>
            <dl className="review-list">
              <div>
                <dt>Period</dt>
                <dd>{pack.contract.label}</dd>
              </div>
              <div>
                <dt>Organization</dt>
                <dd>{pack.organization.name}</dd>
              </div>
              <div>
                <dt>Auto-generation</dt>
                <dd>Monthly on day {pack.contract.schedulerDay}</dd>
              </div>
              <div>
                <dt>Distribution</dt>
                <dd>Zendesk Marketplace search</dd>
              </div>
            </dl>
          </aside>
        </section>

        <section className="metric-grid" aria-label="SLA summary">
          <SummaryCard label="Attainment" value={`${pack.summary.attainmentPct}%`} hint="Met targets divided by applied SLA targets" />
          <SummaryCard label="Targets" value={String(pack.summary.totalTargets)} hint="apply_sla metric instances" />
          <SummaryCard label="Breaches" value={String(pack.summary.breachedTargets)} hint="confirmed breach events" tone="bad" />
          <SummaryCard label="Pending" value={String(pack.summary.pendingTargets)} hint="open targets without fulfillment" />
        </section>

        <section className="panel section">
          <div className="section-header">
            <div>
              <h2>Attainment by metric</h2>
              <p>These totals are designed to reconcile back to Zendesk Explore SLA dashboards.</p>
            </div>
            <span className="tag good">
              <ShieldCheck aria-hidden="true" size={14} />
              &nbsp;Read-only
            </span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Metric</th>
                  <th>Targets</th>
                  <th>Met</th>
                  <th>Breached</th>
                  <th>Attainment</th>
                </tr>
              </thead>
              <tbody>
                {pack.attainmentByMetric.map((metric) => (
                  <tr key={metric.metric}>
                    <td>{metric.label}</td>
                    <td>{metric.total}</td>
                    <td>{metric.met}</td>
                    <td>{metric.breached}</td>
                    <td>
                      <span className={metric.attainmentPct >= 95 ? "tag good" : metric.attainmentPct >= 80 ? "tag warn" : "tag bad"}>
                        {metric.attainmentPct}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel section">
          <div className="section-header">
            <div>
              <h2>Dated breach appendix</h2>
              <p>Ticket-level proof for customer QBRs, contractual SLA reviews, and penalty discussions.</p>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Subject</th>
                  <th>Metric</th>
                  <th>Target</th>
                  <th>Actual</th>
                  <th>Breach time</th>
                  <th>Reason signal</th>
                </tr>
              </thead>
              <tbody>
                {pack.breaches.length === 0 ? (
                  <tr>
                    <td colSpan={7}>No confirmed SLA breaches for this period.</td>
                  </tr>
                ) : (
                  pack.breaches.map((breach) => (
                    <tr key={`${breach.ticketId}-${breach.metric}`}>
                      <td>#{breach.ticketId}</td>
                      <td>{breach.subject}</td>
                      <td>{breach.metricLabel}</td>
                      <td>{breach.targetMinutes} min</td>
                      <td>{breach.actualMinutes ?? "n/a"} min</td>
                      <td>{formatDateTime(breach.breachTime)}</td>
                      <td>{breach.reason}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <div className="two-column">
          <section className="panel section">
            <div className="section-header">
              <div>
                <h2>Methodology</h2>
                <p>Shown to customers so the evidence pack is explainable, not a mystery spreadsheet.</p>
              </div>
            </div>
            <ol className="methodology">
              {pack.methodology.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </section>

          <section className="panel section">
            <div className="section-header">
              <div>
                <h2>Monthly scheduler</h2>
                <p>Backend shape for the marketplace app’s paid tier.</p>
              </div>
              <CalendarClock aria-hidden="true" color="#1d5f96" />
            </div>
            <dl className="review-list">
              <div>
                <dt>Cursor sync</dt>
                <dd>Incremental Ticket Metric Events since last end_time</dd>
              </div>
              <div>
                <dt>Rolling storage</dt>
                <dd>Metric-event history only; no ticket comments or customer PII bodies</dd>
              </div>
              <div>
                <dt>Delivery</dt>
                <dd>Generate PDF/CSV after month close and email the configured CSM</dd>
              </div>
            </dl>
          </section>
        </div>
      </main>
    </div>
  );
}

function SummaryCard({ label, value, hint, tone }: { label: string; value: string; hint: string; tone?: "bad" }) {
  return (
    <article className="metric-card">
      <small>{label}</small>
      <strong style={tone === "bad" ? { color: "#b42318" } : undefined}>{value}</strong>
      <em>{hint}</em>
    </article>
  );
}

function formatDateTime(value: string): string {
  if (!value) {
    return "";
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC"
  }).format(new Date(value));
}
