import type { FixedBlock, Weekday } from "@/lib/types";

export type ClockParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  weekdayIso: Weekday;
  dateKey: string;
  timeKey: string;
};

const WEEKDAY_MAP: Record<string, Weekday> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

const pad = (value: number) => String(value).padStart(2, "0");

export function minutesFromTime(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function timeFromMinutes(minutes: number): string {
  const safe = Math.max(0, Math.min(24 * 60, Math.round(minutes)));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${pad(h)}:${pad(m)}`;
}

export function getZonedNow(timeZone: string, at: Date = new Date()): ClockParts {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  });
  const parts: Record<string, string> = {};
  for (const part of formatter.formatToParts(at)) {
    if (part.type !== "literal") parts[part.type] = part.value;
  }
  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  const hour = Number(parts.hour) % 24;
  const minute = Number(parts.minute);
  const dateKey = `${year}-${pad(month)}-${pad(day)}`;
  return {
    year,
    month,
    day,
    hour,
    minute,
    weekdayIso: WEEKDAY_MAP[parts.weekday] ?? 1,
    dateKey,
    timeKey: `${pad(hour)}:${pad(minute)}`,
  };
}

export function weekdayFromDateKey(dateKey: string): Weekday {
  const [year, month, day] = dateKey.split("-").map(Number);
  const jsDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return (jsDay === 0 ? 7 : jsDay) as Weekday;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function diffCalendarDays(a: string, b: string): number {
  const toUtc = (key: string) => {
    const [year, month, day] = key.split("-").map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((toUtc(a) - toUtc(b)) / 86_400_000);
}

export function startOfWeekKey(dateKey: string): string {
  const weekday = weekdayFromDateKey(dateKey);
  return addDaysToDateKey(dateKey, -(weekday - 1));
}

export function weekKeys(dateKey: string): string[] {
  const start = startOfWeekKey(dateKey);
  return Array.from({ length: 7 }, (_, index) => addDaysToDateKey(start, index));
}

export function formatLongDateFr(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(date);
}

export function formatShortDateFr(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

export function formatWeekRangeFr(dateKey: string): string {
  const keys = weekKeys(dateKey);
  const first = keys[0];
  const last = keys[6];
  const [, fm, fd] = first.split("-").map(Number);
  const [ly, lm, ld] = last.split("-").map(Number);
  const sameMonth = fm === lm;
  const start = sameMonth ? `${fd}` : `${fd} ${formatMonthShortFr(fm)}`;
  return `${start} – ${ld} ${formatMonthShortFr(lm)} ${ly}`;
}

export function formatMonthShortFr(month: number): string {
  const names = [
    "janv.",
    "févr.",
    "mars",
    "avr.",
    "mai",
    "juin",
    "juil.",
    "août",
    "sept.",
    "oct.",
    "nov.",
    "déc.",
  ];
  return names[month - 1] ?? "";
}

export function formatTimeFr(time: string): string {
  const [h, m] = time.split(":").map(Number);
  if (m === 0) return `${h} h`;
  return `${h} h ${pad(m)}`;
}

export function formatDuration(minutes: number): string {
  if (minutes <= 0) return "0 min";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${pad(m)}`;
}

export function formatDueDateTime(dueDate: string): string {
  const [datePart, timePart] = dueDate.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour, minute] = timePart.split(":").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute));
  const formatted = new Intl.DateTimeFormat("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(date);
  return `${formatted} · ${pad(hour)}:${pad(minute)}`;
}

export type DueTone = "past" | "today" | "soon" | "later";

export function dueInfo(dueDate: string, todayKey: string) {
  const dueDateKey = dueDate.slice(0, 10);
  const days = diffCalendarDays(dueDateKey, todayKey);
  let label: string;
  let tone: DueTone;
  if (days < 0) {
    // Une échéance dépassée reste une information neutre : jamais de reproche.
    label = days === -1 ? "J+1" : `J+${-days}`;
    tone = "past";
  } else if (days === 0) {
    label = "Aujourd'hui";
    tone = "today";
  } else if (days === 1) {
    label = "Demain";
    tone = "soon";
  } else if (days <= 6) {
    label = `J-${days}`;
    tone = "soon";
  } else {
    label = `J-${days}`;
    tone = "later";
  }
  return { days, label, tone, dueDateKey };
}

export function relativeFromIso(iso: string, now: Date = new Date()): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "date inconnue";
  const diff = Math.max(0, now.getTime() - then);
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 2) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "hier";
  if (days < 30) return `il y a ${days} j`;
  const months = Math.floor(days / 30);
  return months <= 1 ? "il y a 1 mois" : `il y a ${months} mois`;
}

export function formatHourLabel(minutes: number): string {
  return timeFromMinutes(minutes);
}

export function blocksForDate(blocks: FixedBlock[], dateKey: string): FixedBlock[] {
  const weekday = weekdayFromDateKey(dateKey);
  return blocks
    .filter((block) =>
      block.isRecurring
        ? block.daysOfWeek.includes(weekday)
        : block.oneOffDate === dateKey,
    )
    .sort(
      (a, b) => minutesFromTime(a.startTime) - minutesFromTime(b.startTime),
    );
}

export type Availability = {
  state: "free" | "busy" | "done";
  freeMinutes: number;
  freeUntil: string;
  currentBlock: FixedBlock | null;
  nextBlock: FixedBlock | null;
  todayBlocks: FixedBlock[];
};

export function getAvailability(
  blocks: FixedBlock[],
  now: ClockParts,
  dayEnd = "23:00",
): Availability {
  const todayBlocks = blocksForDate(blocks, now.dateKey);
  const nowMinutes = now.hour * 60 + now.minute;
  const endMinutes = minutesFromTime(dayEnd);
  const currentBlock =
    todayBlocks.find(
      (block) =>
        minutesFromTime(block.startTime) <= nowMinutes &&
        nowMinutes < minutesFromTime(block.endTime),
    ) ?? null;

  if (currentBlock) {
    const nextBlock =
      todayBlocks.find(
        (block) =>
          minutesFromTime(block.startTime) >= minutesFromTime(currentBlock.endTime),
      ) ?? null;
    return {
      state: "busy",
      freeMinutes: 0,
      freeUntil: currentBlock.endTime,
      currentBlock,
      nextBlock,
      todayBlocks,
    };
  }

  const nextBlock =
    todayBlocks.find(
      (block) => minutesFromTime(block.startTime) > nowMinutes,
    ) ?? null;
  const freeUntilMinutes = Math.min(
    nextBlock ? minutesFromTime(nextBlock.startTime) : endMinutes,
    endMinutes,
  );
  const freeMinutes = Math.max(0, freeUntilMinutes - nowMinutes);
  return {
    state: freeMinutes > 0 ? "free" : "done",
    freeMinutes,
    freeUntil: timeFromMinutes(freeUntilMinutes),
    currentBlock: null,
    nextBlock,
    todayBlocks,
  };
}

export type BlockOccurrence = { dateKey: string; block: FixedBlock };

export function upcomingBlockOccurrences(
  blocks: FixedBlock[],
  fromDateKey: string,
  count = 6,
): BlockOccurrence[] {
  const occurrences: BlockOccurrence[] = [];
  for (let offset = 0; offset < 21 && occurrences.length < count; offset += 1) {
    const key = addDaysToDateKey(fromDateKey, offset);
    for (const block of blocksForDate(blocks, key)) {
      occurrences.push({ dateKey: key, block });
      if (occurrences.length >= count) break;
    }
  }
  return occurrences;
}

export function parseDateTimeLocal(value: string) {
  const [datePart, timePart] = value.split("T");
  return { dateKey: datePart, time: timePart };
}
