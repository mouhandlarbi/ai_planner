"use client";

import { Target, Wind } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { askCoach } from "@/lib/chat-events";
import {
  formatDuration,
  formatLongDateFr,
  formatTimeFr,
  getAvailability,
  getZonedNow,
  type ClockParts,
} from "@/lib/time";
import type { FixedBlock } from "@/lib/types";
import { cn } from "@/lib/utils";

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function AvailabilityHero({
  blocks,
  now,
  timezone,
  dayEnd,
}: {
  blocks: FixedBlock[];
  now: ClockParts;
  timezone: string;
  dayEnd: string;
}) {
  const [liveNow, setLiveNow] = useState<ClockParts>(now);

  useEffect(() => {
    const tick = () => setLiveNow(getZonedNow(timezone));
    const timer = window.setInterval(tick, 20_000);
    return () => window.clearInterval(timer);
  }, [timezone]);

  const availability = getAvailability(blocks, liveNow, dayEnd);
  const { state, currentBlock, nextBlock, freeMinutes, freeUntil } = availability;

  let headline: string;
  let detail: string;

  if (state === "busy" && currentBlock) {
    headline = `« ${currentBlock.title} » jusqu'à ${formatTimeFr(currentBlock.endTime)}.`;
    detail = nextBlock
      ? `Tu es dans un bloc fixe. Ensuite : « ${nextBlock.title} » à ${formatTimeFr(nextBlock.startTime)}. Le coach te trouvera une mission pour les creux.`
      : "Tu es dans un bloc fixe. Rien d'autre de prévu aujourd'hui : le coach te trouvera une mission dès que tu seras libre.";
  } else if (state === "free") {
    headline =
      freeMinutes >= 45
        ? `Tu as ${formatDuration(freeMinutes)} devant toi.`
        : `Un créneau de ${formatDuration(freeMinutes)} s'ouvre.`;
    detail = nextBlock
      ? `Libre jusqu'à ${formatTimeFr(freeUntil)}. Prochain bloc : « ${nextBlock.title} » à ${formatTimeFr(nextBlock.startTime)}.`
      : `Libre jusqu'à ${formatTimeFr(freeUntil)}, sans autre bloc fixe aujourd'hui.`;
  } else {
    headline = "La journée est à toi.";
    detail = `Plus de bloc fixe ni de créneau utile avant ${formatTimeFr(dayEnd)}. Repose-toi, ou note une idée pour demain.`;
  }

  const stateLabel =
    state === "free"
      ? "Disponible"
      : state === "busy"
        ? "En bloc fixe"
        : "Journée bouclée";

  return (
    <section className="grid-paper relative overflow-hidden rounded-lg bg-ink text-[#f4f6f0] shadow-[0_28px_60px_-38px_rgba(27,37,35,0.75)]">
      <span
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-signal/20 blur-3xl"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-12 right-2 hidden select-none font-display text-[230px] font-semibold leading-none tracking-[-0.08em] text-white/[0.04] lg:block"
      >
        É
      </span>

      <div className="relative grid gap-7 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-10 lg:p-8">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.06] px-3 py-1 font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#f4f6f0]/85">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  state === "free"
                    ? "animate-pulse bg-[#63d79f]"
                    : state === "busy"
                      ? "bg-[#ff9a6e]"
                      : "bg-white/40",
                )}
              />
              {stateLabel}
            </span>
            <span className="font-mono text-[11.5px] tabular text-[#f4f6f0]/55">
              {capitalize(formatLongDateFr(liveNow.dateKey))} · {liveNow.timeKey}
            </span>
          </div>

          <h1 className="mt-4 max-w-[22ch] text-[30px] leading-[1.03] tracking-[-0.035em] text-[#f6f7f2] sm:text-[38px] lg:text-[42px]">
            {headline}
          </h1>
          <p className="mt-3 max-w-[54ch] text-[13.5px] leading-relaxed text-[#f4f6f0]/70 sm:text-[14px]">
            {detail}
          </p>
        </div>

        <div className="flex min-w-0 flex-col gap-2.5 sm:flex-row sm:flex-wrap lg:w-[224px] lg:flex-col lg:flex-nowrap">
          <Button
            variant="signal"
            className="h-11 justify-center px-5 text-[14px]"
            onClick={() =>
              askCoach("Je suis prêt, donne-moi une mission pour maintenant.")
            }
          >
            <Target size={16} />
            Lancer une mission
          </Button>
          <Button
            variant="ghost"
            className="h-11 justify-center border-white/15 bg-white/[0.06] px-5 text-[14px] text-[#f4f6f0] hover:border-white/25 hover:bg-white/[0.12]"
            onClick={() => askCoach("Je suis fatigué, je fais quoi ?")}
          >
            <Wind size={16} />
            Je suis fatigué
          </Button>
          <button
            type="button"
            onClick={() =>
              askCoach("Je n'ai que 30 minutes, qu'est-ce que je peux faire ?")
            }
            className="mt-0.5 self-start px-1 text-[12.5px] text-[#f4f6f0]/55 underline decoration-white/20 underline-offset-4 transition-colors hover:text-[#f4f6f0]/90 sm:self-center lg:self-start"
          >
            Seulement 30 min ?
          </button>
        </div>
      </div>
    </section>
  );
}
