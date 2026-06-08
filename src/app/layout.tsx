import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zendesk SLA Evidence Pack",
  description: "Read-only per-customer SLA attainment and breach evidence packs for Zendesk Support."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
