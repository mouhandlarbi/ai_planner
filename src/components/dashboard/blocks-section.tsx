"use client";

import { Clock3, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { ClockParts } from "@/lib/time";
import type { FixedBlock } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BlockModal, type BlockModalState } from "./block-modal";
import { Timeline } from "./timeline";

export function BlocksSection({
  blocks,
  now,
  todayKey,
  timezone,
}: {
  blocks: FixedBlock[];
  now: ClockParts;
  todayKey: string;
  timezone: string;
}) {
  const [view, setView] = useState<"day" | "week">("day");
  const [modal, setModal] = useState<BlockModalState | null>(null);

  return (
    <section className="rounded-md border border-line bg-surface shadow-[var(--shadow-soft)]">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-line px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted">
            <Clock3 size={13} />
            Blocs fixes
          </div>
          <h2 className="mt-1 font-display text-[21px] leading-tight tracking-[-0.025em]">
            Le temps déjà pris
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Période affichée"
            className="inline-flex rounded-sm border border-line bg-canvas/70 p-0.5"
          >
            {(["day", "week"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={view === option}
                onClick={() => setView(option)}
                className={cn(
                  "h-8 rounded-[5px] px-3 text-[12.5px] font-medium transition-colors",
                  view === option
                    ? "bg-surface text-ink shadow-[0_1px_2px_rgba(27,37,35,0.14)]"
                    : "text-muted hover:text-ink",
                )}
              >
                {option === "day" ? "Jour" : "Semaine"}
              </button>
            ))}
          </div>
          <Button size="sm" variant="primary" onClick={() => setModal({ mode: "create" })}>
            <Plus size={15} />
            Bloc fixe
          </Button>
        </div>
      </header>

      <Timeline
        view={view}
        blocks={blocks}
        now={now}
        timezone={timezone}
        onEdit={(block) => setModal({ mode: "edit", block })}
      />

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-[12px] text-muted sm:px-5">
        <span>
          Touche un bloc pour le modifier. Les blocs fixes réduisent
          automatiquement ta disponibilité réelle.
        </span>
        <span className="font-mono text-[11px] uppercase tracking-[0.1em]">
          {blocks.length} bloc{blocks.length > 1 ? "s" : ""}
        </span>
      </footer>

      {modal ? (
        <BlockModal
          key={modal.mode === "edit" ? modal.block.id : "new"}
          state={modal}
          todayKey={todayKey}
          onClose={() => setModal(null)}
        />
      ) : null}
    </section>
  );
}
