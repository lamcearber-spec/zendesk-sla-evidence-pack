export default function PrivacyPage() {
  return (
    <main className="info-page">
      <h1>Privacy Policy</h1>
      <p>
        SLA Evidence Pack is a read-only reporting app for Zendesk Support. It reads SLA policies, ticket
        metric events, ticket metadata, and organization metadata to generate customer-ready SLA reports.
      </p>
      <p>
        The app does not read ticket comments, does not request write access, and does not create, update,
        delete, or modify Zendesk data. Stored history is limited to report configuration, cursor state, and
        metric-event evidence needed for stable month-close reporting.
      </p>
      <p>
        Live Zendesk API access is performed server-side through the app&apos;s Zendesk Global OAuth client.
        Customers are not asked to paste Zendesk API tokens, local OAuth tokens, passwords, or credentials
        into the app.
      </p>
      <p>
        Support contact: <a href="mailto:support@konverter-pro.de">support@konverter-pro.de</a>
      </p>
    </main>
  );
}
