import type { ReactNode } from "react";

export function PageHeading({
  kicker,
  title,
  description,
  actions,
}: {
  kicker: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted">
          <span className="h-px w-5 bg-line-strong" aria-hidden />
          {kicker}
        </div>
        <h1 className="mt-2.5 text-[32px] leading-[1.02] tracking-[-0.035em] sm:text-[40px]">
          {title}
        </h1>
        {description ? (
          <p className="mt-2.5 max-w-[64ch] text-[14px] leading-relaxed text-ink-2">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </header>
  );
}
