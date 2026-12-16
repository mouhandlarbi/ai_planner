import { cn } from "@/lib/utils";
import { STATUS_LABELS, type SkillStatus } from "@/lib/types";

export const statusPalette: Record<
  SkillStatus,
  { text: string; soft: string; dot: string; bar: string }
> = {
  en_exploration: {
    text: "text-cobalt",
    soft: "bg-cobalt-soft",
    dot: "bg-cobalt",
    bar: "bg-cobalt",
  },
  favori: {
    text: "text-green",
    soft: "bg-green-soft",
    dot: "bg-green",
    bar: "bg-green",
  },
  en_pause_archive: {
    text: "text-slate",
    soft: "bg-slate-soft",
    dot: "bg-slate",
    bar: "bg-slate",
  },
  maitrise: {
    text: "text-violet",
    soft: "bg-violet-soft",
    dot: "bg-violet",
    bar: "bg-violet",
  },
};

export const statusTone: Record<
  SkillStatus,
  "cobalt" | "green" | "slate" | "violet"
> = {
  en_exploration: "cobalt",
  favori: "green",
  en_pause_archive: "slate",
  maitrise: "violet",
};

export function StatusChip({
  status,
  className,
}: {
  status: SkillStatus;
  className?: string;
}) {
  const palette = statusPalette[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium leading-none",
        palette.soft,
        palette.text,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", palette.dot)} aria-hidden />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function DueChip({
  label,
  tone,
  className,
}: {
  label: string;
  tone: "past" | "today" | "soon" | "later";
  className?: string;
}) {
  const classes = {
    past: "bg-surface-2 text-ink-2",
    today: "bg-signal-soft text-signal",
    soon: "bg-amber-soft text-amber",
    later: "bg-surface-2 text-ink-2",
  }[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 font-mono text-[11px] font-medium leading-none tabular",
        classes,
        className,
      )}
    >
      {label}
    </span>
  );
}
