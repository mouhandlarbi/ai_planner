import { cn, clamp } from "@/lib/utils";

const toneClasses: Record<string, string> = {
  ink: "bg-ink",
  cobalt: "bg-cobalt",
  signal: "bg-signal",
  green: "bg-green",
  violet: "bg-violet",
  amber: "bg-amber",
  slate: "bg-slate",
};

const sizeClasses = {
  sm: "h-1",
  md: "h-1.5",
  lg: "h-2",
};

export function Progress({
  value,
  tone = "ink",
  size = "md",
  className,
  label,
}: {
  value: number;
  tone?: keyof typeof toneClasses;
  size?: keyof typeof sizeClasses;
  className?: string;
  label?: string;
}) {
  const width = clamp(value);
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={width}
      aria-label={label ?? "Progression"}
      className={cn("w-full overflow-hidden rounded-full bg-surface-3", sizeClasses[size], className)}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-300", toneClasses[tone] ?? toneClasses.ink)}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}
