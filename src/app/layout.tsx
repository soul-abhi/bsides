import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Cormorant_Garamond, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import "./signal.css";
import "./readability.css";
import "./delhi-map.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "BSides Delhi | Security Community",
  description: "Community-run security talks, workshops, villages and capture the flag in New Delhi / NCR. Event date and venue TBA; CTF programme proposed.",
};

const introPreference = `try{if(document.cookie.split(';').some(function(c){return c.trim()==='void-intro=1'})){document.documentElement.dataset.intro='seen'}}catch{}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introPreference }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
