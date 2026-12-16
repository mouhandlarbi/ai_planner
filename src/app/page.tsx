import Link from "next/link";
import { AvailabilityHero } from "@/components/dashboard/availability-hero";
import { BlocksSection } from "@/components/dashboard/blocks-section";
import { DeadlinesPanel } from "@/components/dashboard/deadlines-panel";
import { SessionHistory } from "@/components/dashboard/session-history";
import {
  getAppSettings,
  getDeadlines,
  getFixedBlocks,
  getSessionLogs,
  getSkills,
} from "@/lib/store";
import { getZonedNow } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const settings = getAppSettings();
  const now = getZonedNow(settings.timezone);
  const blocks = getFixedBlocks();
  const deadlines = getDeadlines();
  const logs = getSessionLogs(5);
  const skills = getSkills();

  const activeDeadlines = deadlines.filter((deadline) => deadline.status === "active");
  const explorations = skills.filter((skill) => skill.category === "exploration");
  const projects = skills.filter((skill) => skill.category === "projet");

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex items-center gap-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted">
          <span className="h-px w-5 bg-line-strong" aria-hidden />
          Ton cap du moment
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted">
          <span>
            <span className="font-mono text-ink-2">{activeDeadlines.length}</span>{" "}
            échéance{activeDeadlines.length > 1 ? "s" : ""} active
            {activeDeadlines.length > 1 ? "s" : ""}
          </span>
          <Link href="/radar" className="transition-colors hover:text-ink">
            <span className="font-mono text-ink-2">{explorations.length}</span> au
            radar
          </Link>
          <Link href="/projets" className="transition-colors hover:text-ink">
            <span className="font-mono text-ink-2">{projects.length}</span> projet
            {projects.length > 1 ? "s" : ""}
          </Link>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_364px] xl:items-start">
        <div className="min-w-0 space-y-6">
          <AvailabilityHero
            blocks={blocks}
            now={now}
            timezone={settings.timezone}
            dayEnd={settings.dayEnd}
          />
          <BlocksSection
            blocks={blocks}
            now={now}
            todayKey={now.dateKey}
            timezone={settings.timezone}
          />
          <SessionHistory logs={logs} />
        </div>

        <DeadlinesPanel deadlines={deadlines} todayKey={now.dateKey} />
      </div>
    </div>
  );
}
