import { StickyNote } from "lucide-react";
import { formatShortDateFr } from "@/lib/time";
import type { SessionLog } from "@/lib/types";

export function SessionHistory({ logs }: { logs: SessionLog[] }) {
  return (
    <section className="rounded-md border border-line bg-surface shadow-[var(--shadow-soft)]">
      <header className="border-b border-line px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted">
          <StickyNote size={13} />
          Journal
        </div>
        <h2 className="mt-1 font-display text-[21px] leading-tight tracking-[-0.025em]">
          Ce qui a avancé récemment
        </h2>
      </header>

      {logs.length === 0 ? (
        <p className="px-4 py-6 text-[13px] leading-relaxed text-muted sm:px-5">
          Aucune session enregistrée pour l&apos;instant. Raconte au coach ce que
          tu viens d&apos;apprendre ou de terminer : il laissera une trace ici.
        </p>
      ) : (
        <ol className="divide-y divide-line">
          {logs.map((log) => (
            <li key={log.id} className="flex gap-3 px-4 py-3 sm:gap-4 sm:px-5">
              <span className="w-[56px] shrink-0 pt-0.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-muted">
                {formatShortDateFr(log.date)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-[13px] font-medium text-ink">
                    {log.targetName ?? "Élément supprimé"}
                  </span>
                  {log.progressDelta ? (
                    <span className="rounded-full bg-green-soft px-2 py-0.5 font-mono text-[10.5px] font-medium leading-none text-green">
                      {log.progressDelta}
                    </span>
                  ) : null}
                  {log.energy ? (
                    <span className="rounded-full bg-surface-2 px-2 py-0.5 font-mono text-[10.5px] leading-none text-ink-2">
                      énergie {log.energy}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">
                  {log.summary}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
