import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden
      className={cn("size-9 shrink-0", className)}
    >
      <rect width="64" height="64" rx="15" fill="#1b2523" />
      <g stroke="#f1f3ec" strokeWidth="4.2" strokeLinecap="round">
        <line x1="15" y1="20" x2="49" y2="20" />
        <line x1="15" y1="33" x2="41" y2="33" />
        <line x1="15" y1="46" x2="32" y2="46" />
      </g>
      <line
        x1="20"
        y1="50"
        x2="46"
        y2="15"
        stroke="#ef5a28"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="46" cy="15" r="4.2" fill="#ef5a28" stroke="#1b2523" strokeWidth="1.6" />
    </svg>
  );
}

export function Logo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <LogoMark className={compact ? "size-8" : "size-10"} />
      <div className="leading-none">
        <div
          className={cn(
            "font-display font-semibold tracking-[-0.04em] text-ink",
            compact ? "text-[22px]" : "text-[26px]",
          )}
        >
          Élan
        </div>
        {!compact ? (
          <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
            planner &amp; coach
          </div>
        ) : null}
      </div>
    </div>
  );
}
