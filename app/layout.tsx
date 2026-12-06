import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zuri Hair & Beauty — Nairobi | Book Online (SAMPLE DEMO)",
  description:
    "Sample booking demo for Zuri Hair & Beauty, Nairobi. Pick a service, pick a time, get confirmed instantly on WhatsApp. Sample data only.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
