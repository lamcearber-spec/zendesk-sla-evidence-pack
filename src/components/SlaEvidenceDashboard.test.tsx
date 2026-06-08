import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SlaEvidenceDashboard } from "./SlaEvidenceDashboard";
import { buildEvidencePack } from "@/lib/zendesk/evidence";
import {
  fixtureContract,
  fixtureEvents,
  fixtureOrganizations,
  fixturePolicies,
  fixtureTickets
} from "@/lib/zendesk/fixtures";

const pack = buildEvidencePack({
  organizationId: 501,
  contract: fixtureContract,
  events: fixtureEvents,
  organizations: fixtureOrganizations,
  policies: fixturePolicies,
  tickets: fixtureTickets
});

describe("SlaEvidenceDashboard", () => {
  it("renders the customer SLA report, breach appendix, methodology, and export links", () => {
    render(<SlaEvidenceDashboard pack={pack} />);

    expect(screen.getByRole("heading", { name: "Acme Robotics SLA Evidence Pack" })).toBeInTheDocument();
    expect(screen.getByText("60%")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Dated breach appendix" })).toBeInTheDocument();
    expect(screen.getByText("Warehouse controller offline during shift change")).toBeInTheDocument();
    expect(screen.getAllByText("Ticket Metric Events", { exact: false }).length).toBeGreaterThan(1);
    expect(screen.getByRole("link", { name: "Download CSV" })).toHaveAttribute(
      "href",
      "/api/report/csv?organizationId=501"
    );
    expect(screen.getByRole("link", { name: "Printable report" })).toHaveAttribute(
      "href",
      "/api/report/pdf?organizationId=501"
    );
  });
});
