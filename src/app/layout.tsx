import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import {
  Bricolage_Grotesque,
  Instrument_Sans,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/shell/app-shell";
import { getPublicAiConfig, getSettingsRecord } from "@/lib/store";

export const dynamic = "force-dynamic";

const bodyFont = Instrument_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
});

const headingFont = Bricolage_Grotesque({
  variable: "--font-heading",
  subsets: ["latin"],
  display: "swap",
});

const monoFont = JetBrains_Mono({
  variable: "--font-code",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Élan — planner personnel & coach IA",
    template: "%s · Élan",
  },
  description:
    "Élan est un planner local-first : blocs fixes, échéances souples, radar d'exploration, backlog de projets et un coach IA qui s'adapte à ton temps réel.",
  applicationName: "Élan",
  appleWebApp: {
    capable: true,
    title: "Élan",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#edf0ea",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const record = getSettingsRecord();
  const ai = getPublicAiConfig();

  return (
    <html
      lang="fr"
      className={`${bodyFont.variable} ${headingFont.variable} ${monoFont.variable}`}
    >
      <body>
        <AppShell
          ai={ai}
          needsTimezoneDetection={!record.timezone_detected}
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
