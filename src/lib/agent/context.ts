import {
  getAppSettings,
  getDeadlines,
  getFixedBlocks,
  getSessionLogs,
  getSkills,
} from "@/lib/store";
import {
  DAY_SHORT,
  STATUS_LABELS,
  type Deadline,
  type Skill,
} from "@/lib/types";
import {
  dueInfo,
  formatDuration,
  formatDueDateTime,
  formatLongDateFr,
  formatShortDateFr,
  formatTimeFr,
  getAvailability,
  getZonedNow,
  relativeFromIso,
  upcomingBlockOccurrences,
  weekdayFromDateKey,
} from "@/lib/time";

function availabilityLine(
  settings: ReturnType<typeof getAppSettings>,
  blocks: ReturnType<typeof getFixedBlocks>,
  now: ReturnType<typeof getZonedNow>,
) {
  const availability = getAvailability(blocks, now, settings.dayEnd);
  if (availability.state === "busy" && availability.currentBlock) {
    const block = availability.currentBlock;
    const next = availability.nextBlock
      ? ` Prochain bloc : ${availability.nextBlock.title} à ${formatTimeFr(availability.nextBlock.startTime)}.`
      : "";
    return `Occupé par « ${block.title} » jusqu'à ${formatTimeFr(block.endTime)}.${next}`;
  }
  if (availability.state === "free") {
    const next = availability.nextBlock
      ? ` Prochain bloc : « ${availability.nextBlock.title} » à ${formatTimeFr(availability.nextBlock.startTime)}.`
      : "";
    return `Libre maintenant, jusqu'à ${formatTimeFr(availability.freeUntil)} (${formatDuration(availability.freeMinutes)} disponibles).${next}`;
  }
  return `Plus de créneau utile aujourd'hui avant ${formatTimeFr(settings.dayEnd)}.`;
}

function deadlineBlock(deadline: Deadline, todayKey: string) {
  const due = dueInfo(deadline.dueDate, todayKey);
  const lines: string[] = [];
  lines.push(
    `- [${deadline.id}] « ${deadline.title} » · échéance ${formatDueDateTime(deadline.dueDate)} (${due.label}) · avancement ${deadline.progress} %`,
  );
  if (deadline.description) {
    lines.push(`  description : ${deadline.description}`);
  }
  if (deadline.subtasks.length > 0) {
    const subtasks = deadline.subtasks
      .map((task) => `${task.done ? "[x]" : "[ ]"} ${task.label}`)
      .join(" · ");
    lines.push(`  sous-tâches : ${subtasks}`);
  }
  return lines.join("\n");
}

function skillBlock(skill: Skill) {
  const lines: string[] = [];
  const category = skill.category === "projet" ? "projet" : "radar";
  lines.push(
    `- [${skill.id}] « ${skill.name} » · ${category} · ${skill.status} (${STATUS_LABELS[skill.status]}) · ${skill.progress} % · ${skill.sessionCount} session${skill.sessionCount > 1 ? "s" : ""} · MAJ ${relativeFromIso(skill.lastUpdated)}`,
  );
  if (skill.description) lines.push(`  description : ${skill.description}`);
  if (skill.contextNote) lines.push(`  contexte : ${skill.contextNote}`);
  if (skill.achievements.length > 0) {
    lines.push(`  réalisations : ${skill.achievements.join(" · ")}`);
  }
  if (skill.blockers.length > 0) {
    lines.push(`  blocages : ${skill.blockers.join(" · ")}`);
  }
  if (skill.steps.length > 0) {
    const done = skill.steps.filter((step) => step.done).length;
    const next = skill.steps.find((step) => !step.done);
    lines.push(
      `  micro-étapes : ${done}/${skill.steps.length}${next ? ` · prochaine : ${next.label}` : " · toutes terminées"}`,
    );
  }
  return lines.join("\n");
}

export function buildAgentContext(): string {
  const settings = getAppSettings();
  const now = getZonedNow(settings.timezone);
  const blocks = getFixedBlocks();
  const deadlines = getDeadlines();
  const skills = getSkills();
  const logs = getSessionLogs(6);

  const todayBlocks = blocks.filter((block) =>
    block.isRecurring
      ? block.daysOfWeek.includes(now.weekdayIso)
      : block.oneOffDate === now.dateKey,
  );
  const upcoming = upcomingBlockOccurrences(blocks, now.dateKey, 10)
    .filter(
      (occurrence) =>
        occurrence.dateKey !== now.dateKey ||
        occurrence.block.endTime > now.timeKey,
    )
    .slice(0, 6);

  const activeDeadlines = deadlines
    .filter((deadline) => deadline.status === "active")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const doneDeadlines = deadlines.filter((deadline) => deadline.status === "done");

  const sections: string[] = [];
  sections.push("=== CONTEXTE EN TEMPS RÉEL ===");
  sections.push(
    `Date et heure : ${formatLongDateFr(now.dateKey)} ${now.year}, ${now.timeKey} (${settings.timezone}).`,
  );
  sections.push(`Fin de journée configurée : ${formatTimeFr(settings.dayEnd)}.`);
  sections.push(`Disponibilité : ${availabilityLine(settings, blocks, now)}`);

  sections.push("");
  sections.push("BLOCS FIXES AUJOURD'HUI :");
  if (todayBlocks.length === 0) {
    sections.push("- Aucun bloc fixe aujourd'hui.");
  } else {
    for (const block of todayBlocks) {
      sections.push(
        `- ${block.title} · ${formatTimeFr(block.startTime)}–${formatTimeFr(block.endTime)}`,
      );
    }
  }

  sections.push("");
  sections.push("PROCHAINS BLOCS (7 jours) :");
  if (upcoming.length === 0) {
    sections.push("- Aucun bloc prévu.");
  } else {
    for (const occurrence of upcoming) {
      sections.push(
        `- ${DAY_SHORT[weekdayFromDateKey(occurrence.dateKey)]} ${formatShortDateFr(occurrence.dateKey)} · ${occurrence.block.title} · ${formatTimeFr(occurrence.block.startTime)}–${formatTimeFr(occurrence.block.endTime)}`,
      );
    }
  }

  sections.push("");
  sections.push("ÉCHÉANCES ACTIVES (triées par urgence) :");
  if (activeDeadlines.length === 0) {
    sections.push("- Aucune échéance active.");
  } else {
    for (const deadline of activeDeadlines) {
      sections.push(deadlineBlock(deadline, now.dateKey));
    }
  }
  sections.push(`Échéances terminées : ${doneDeadlines.length}.`);

  sections.push("");
  sections.push("COMPÉTENCES ET PROJETS :");
  if (skills.length === 0) {
    sections.push("- Aucune compétence enregistrée.");
  } else {
    for (const skill of skills) {
      sections.push(skillBlock(skill));
    }
  }

  sections.push("");
  sections.push("DERNIÈRES SESSIONS :");
  if (logs.length === 0) {
    sections.push("- Aucune session enregistrée.");
  } else {
    for (const log of logs) {
      sections.push(
        `- ${formatShortDateFr(log.date)} · ${log.targetName ?? "élément supprimé"} · ${log.summary}${log.progressDelta ? ` · ${log.progressDelta}` : ""}`,
      );
    }
  }

  sections.push("");
  sections.push(
    "Rappel : les identifiants entre crochets servent aux outils. Ne les montre pas à l'utilisateur.",
  );

  return sections.join("\n");
}
