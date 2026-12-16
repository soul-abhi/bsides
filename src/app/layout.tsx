import type { Metadata } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import { DisplayFont } from "@/components/display-font";
import { VisitTracker } from "@/components/visit-tracker";
import { content } from "@/content/site";
import "./globals.css";
import "./signal.css";
import "./readability.css";
import "./sections.css";
import "./delhi-map.css";

// Self-hosted variable fonts: no build-time Google Fonts request, so the build
// is unaffected by TLS-intercepting proxies (SELF_SIGNED_CERT_IN_CHAIN). The
// display face is loaded at runtime by DisplayFont for the same reason.
const cormorant = localFont({
  src: [
    { path: "../fonts/CormorantGaramond-Variable.woff2", weight: "300 700", style: "normal" },
    { path: "../fonts/CormorantGaramond-Italic-Variable.woff2", weight: "300 700", style: "italic" },
  ],
  variable: "--font-cormorant",
  display: "swap",
});

const jetbrains = localFont({
  src: "../fonts/JetBrainsMono-Variable.woff2",
  weight: "100 800",
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${content.event.name} | Security Community`,
  description: `${content.event.date} in ${content.event.location}. Venue: ${content.event.venue}. ${content.event.programme.join(", ")} and much more.`,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jetbrains.variable}`}>
      <body>
        <DisplayFont />
        <VisitTracker />
        {children}
      </body>
    </html>
  );
}
