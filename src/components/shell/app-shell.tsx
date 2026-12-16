"use client";

import {
  ArrowUpRight,
  CalendarDays,
  Layers,
  MessageCircle,
  Radar,
  Settings2,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useState, type ReactNode } from "react";
import { ChatDock } from "@/components/chat/chat-dock";
import { Logo, LogoMark } from "@/components/shell/logo";
import { ServiceWorkerRegister } from "@/components/shell/sw-register";
import { TimezoneSync } from "@/components/shell/timezone-sync";
import type { PublicAiConfig } from "@/lib/types";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Aujourd'hui", icon: CalendarDays },
  { href: "/radar", label: "Radar", icon: Radar },
  { href: "/projets", label: "Projets", icon: Layers },
  { href: "/reglages", label: "Réglages", icon: Settings2 },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({
  ai,
  needsTimezoneDetection,
  children,
}: {
  ai: PublicAiConfig;
  needsTimezoneDetection: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [chatOpen, setChatOpen] = useState(false);
  const openChat = useCallback(() => setChatOpen(true), []);
  const closeChat = useCallback(() => setChatOpen(false), []);

  return (
    <div className="flex min-h-dvh">
      <TimezoneSync enabled={needsTimezoneDetection} />
      <ServiceWorkerRegister />

      {/* Rail desktop */}
      <aside className="sticky top-0 hidden h-dvh w-[236px] shrink-0 flex-col border-r border-line bg-surface px-4 pb-5 pt-6 lg:flex">
        <Link href="/" aria-label="Élan, accueil" className="w-fit rounded-sm">
          <Logo />
        </Link>

        <div className="mt-9 mb-2 px-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
          Espace
        </div>
        <nav className="flex flex-col gap-1" aria-label="Navigation principale">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex items-center gap-3 rounded-sm px-3 py-2.5 text-[14px] font-medium transition-colors",
                  active
                    ? "bg-ink text-[#f4f6f0]"
                    : "text-ink-2 hover:bg-surface-2 hover:text-ink",
                )}
              >
                <Icon
                  size={17}
                  strokeWidth={active ? 2.1 : 1.8}
                  className={active ? "text-signal" : "text-muted group-hover:text-ink-2"}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3">
          <div className="grid-paper rounded-md bg-ink p-4 text-[#f4f6f0]">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#f4f6f0]/60">
              <Sparkles size={12} className="text-signal" />
              Coach IA
            </div>
            <p className="mt-2 font-display text-[18px] leading-[1.15] text-[#f4f6f0]">
              Un doute sur la prochaine étape ?
            </p>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#f4f6f0]/65">
              Une mission calée sur ton temps réel et ton énergie.
            </p>
            {!ai.hasKey ? (
              <Link
                href="/reglages"
                className="mt-2.5 inline-flex items-center gap-1 text-[12px] font-medium text-[#ffb598] underline-offset-4 hover:underline"
              >
                Ajouter la clé Gemini
                <ArrowUpRight size={13} />
              </Link>
            ) : null}
            <button
              type="button"
              onClick={openChat}
              className="mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-sm bg-signal text-[13px] font-medium text-white transition-colors hover:bg-[#dc4d1f]"
            >
              Ouvrir le coach
              <ArrowUpRight size={15} />
            </button>
          </div>
          <p className="px-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            Données locales · SQLite
          </p>
        </div>
      </aside>

      {/* Colonne principale */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-canvas/90 px-4 py-3 backdrop-blur-md lg:hidden">
          <Link href="/" aria-label="Élan, accueil" className="rounded-sm">
            <Logo compact />
          </Link>
          <button
            type="button"
            onClick={openChat}
            className="inline-flex h-9 items-center gap-2 rounded-sm bg-ink px-3.5 text-[13px] font-medium text-[#f4f6f0]"
          >
            <MessageCircle size={15} className="text-signal" />
            Coach
          </button>
        </header>

        <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-9 lg:pb-14 lg:pt-9">
          {children}
        </main>

        {/* Barre d'onglets mobile */}
        <nav
          aria-label="Navigation principale"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
        >
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors",
                  active ? "text-ink" : "text-muted hover:text-ink-2",
                )}
              >
                <span
                  className={cn(
                    "grid h-7 w-11 place-items-center rounded-full transition-colors",
                    active && "bg-ink text-signal",
                  )}
                >
                  <Icon size={17} strokeWidth={active ? 2.1 : 1.8} />
                </span>
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <ChatDock ai={ai} open={chatOpen} onOpen={openChat} onClose={closeChat} />
    </div>
  );
}
