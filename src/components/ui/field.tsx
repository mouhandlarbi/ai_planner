import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const inputClass =
  "h-10 w-full rounded-sm border border-line bg-surface px-3 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-cobalt focus:outline-none focus:ring-2 focus:ring-cobalt/15 disabled:opacity-50";

export const textareaClass =
  "w-full resize-y rounded-sm border border-line bg-surface px-3 py-2.5 text-sm leading-relaxed text-ink placeholder:text-muted/70 transition-colors focus:border-cobalt focus:outline-none focus:ring-2 focus:ring-cobalt/15 disabled:opacity-50";

export const selectClass =
  "h-10 w-full appearance-none rounded-sm border border-line bg-surface px-3 pr-8 text-sm text-ink transition-colors focus:border-cobalt focus:outline-none focus:ring-2 focus:ring-cobalt/15 disabled:opacity-50";

export function Label({
  htmlFor,
  children,
  hint,
  className,
}: {
  htmlFor?: string;
  children: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn(
        "mb-1.5 flex items-baseline justify-between gap-3 text-[12.5px] font-medium text-ink-2",
        className,
      )}
    >
      <span>{children}</span>
      {hint ? <span className="text-[11.5px] font-normal text-muted">{hint}</span> : null}
    </label>
  );
}

export function Field({
  label,
  hint,
  htmlFor,
  children,
  className,
}: {
  label: ReactNode;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label htmlFor={htmlFor} hint={hint}>
        {label}
      </Label>
      {children}
    </div>
  );
}
