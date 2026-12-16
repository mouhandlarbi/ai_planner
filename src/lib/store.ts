import { getDb } from "@/lib/db";
import { getZonedNow, minutesFromTime } from "@/lib/time";
import type {
  BlockColor,
  Deadline,
  DeadlineStatus,
  ExportPayload,
  FixedBlock,
  SessionLog,
  Skill,
  SkillCategory,
  SkillStatus,
  SkillStep,
  Subtask,
  Weekday,
} from "@/lib/types";

const nowIso = () => new Date().toISOString();

function parseStringArray(value: unknown): string[] {
  try {
    const parsed = JSON.parse(String(value ?? "[]"));
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function parseWeekdays(value: unknown): Weekday[] {
  try {
    const parsed = JSON.parse(String(value ?? "[]"));
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((day) => Number(day))
      .filter((day): day is Weekday => Number.isInteger(day) && day >= 1 && day <= 7);
  } catch {
    return [];
  }
}

type FixedBlockRow = {
  id: string;
  title: string;
  days_of_week: string;
  one_off_date: string | null;
  start_time: string;
  end_time: string;
  is_recurring: number;
  color: string;
  created_at: string;
};

type DeadlineRow = {
  id: string;
  title: string;
  description: string | null;
  due_date: string;
  progress: number;
  status: string;
  created_at: string;
  completed_at: string | null;
};

type SubtaskRow = {
  id: string;
  deadline_id: string;
  label: string;
  done: number;
  sort_order: number;
};

type SkillRow = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  status: string;
  progress: number;
  context_note: string | null;
  achievements: string;
  blockers: string;
  session_count: number;
  last_updated: string;
  created_at: string;
};

type SkillStepRow = {
  id: string;
  skill_id: string;
  label: string;
  done: number;
  sort_order: number;
};

type SessionLogRow = {
  id: string;
  date: string;
  target_type: string;
  target_id: string | null;
  target_name: string | null;
  summary: string;
  progress_delta: string | null;
  energy: string | null;
  created_at: string;
};

function mapFixedBlock(row: FixedBlockRow): FixedBlock {
  return {
    id: row.id,
    title: row.title,
    daysOfWeek: parseWeekdays(row.days_of_week),
    oneOffDate: row.one_off_date,
    startTime: row.start_time,
    endTime: row.end_time,
    isRecurring: Boolean(row.is_recurring),
    color: (row.color as BlockColor) || "cobalt",
    createdAt: row.created_at,
  };
}

function mapSubtask(row: SubtaskRow): Subtask {
  return {
    id: row.id,
    deadlineId: row.deadline_id,
    label: row.label,
    done: Boolean(row.done),
    sortOrder: row.sort_order,
  };
}

function mapSkillStep(row: SkillStepRow): SkillStep {
  return {
    id: row.id,
    skillId: row.skill_id,
    label: row.label,
    done: Boolean(row.done),
    sortOrder: row.sort_order,
  };
}

function mapSessionLog(row: SessionLogRow): SessionLog {
  return {
    id: row.id,
    date: row.date,
    targetType: row.target_type === "deadline" ? "deadline" : "skill",
    targetId: row.target_id,
    targetName: row.target_name,
    summary: row.summary,
    progressDelta: row.progress_delta,
    energy: row.energy,
    createdAt: row.created_at,
  };
}

export function getSettingsRecord(): Record<string, string> {
  const rows = getDb().prepare("SELECT key, value FROM settings").all() as {
    key: string;
    value: string;
  }[];
  return Object.fromEntries(rows.map((row) => [row.key, row.value]));
}

export function getAppSettings() {
  const record = getSettingsRecord();
  return {
    timezone: record.timezone || "Africa/Casablanca",
    dayEnd: record.day_end || "23:00",
    model: record.model || "gemini-3.1-flash-lite",
  };
}

export function getAiConfig() {
  const record = getSettingsRecord();
  const storedKey = record.google_api_key?.trim() || "";
  const envKey =
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    "";
  const apiKey = storedKey || envKey || null;
  return {
    apiKey,
    keySource: storedKey ? ("settings" as const) : envKey ? ("env" as const) : ("none" as const),
    model: record.model || "gemini-3.1-flash-lite",
  };
}

export function getPublicAiConfig() {
  const config = getAiConfig();
  const key = config.apiKey ?? "";
  return {
    hasKey: Boolean(key),
    keySource: config.keySource,
    keyHint: key ? `•••• ${key.slice(-4)}` : null,
    model: config.model,
  };
}

export function saveSettings(input: {
  timezone?: string;
  dayEnd?: string;
  model?: string;
  apiKey?: string;
}) {
  const db = getDb();
  const upsert = db.prepare(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  );
  if (input.timezone) upsert.run("timezone", input.timezone);
  if (input.dayEnd) upsert.run("day_end", input.dayEnd);
  if (input.model) upsert.run("model", input.model);
  if (input.apiKey !== undefined) {
    const trimmed = input.apiKey.trim();
    if (trimmed) upsert.run("google_api_key", trimmed);
    else db.prepare("DELETE FROM settings WHERE key = 'google_api_key'").run();
  }
}

export function setSetting(key: string, value: string) {
  getDb()
    .prepare(
      "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    )
    .run(key, value);
}

export function getFixedBlocks(): FixedBlock[] {
  const rows = getDb()
    .prepare("SELECT * FROM fixed_blocks ORDER BY start_time ASC, title ASC")
    .all() as unknown as FixedBlockRow[];
  return rows.map(mapFixedBlock);
}

export function getFixedBlock(id: string): FixedBlock | null {
  const row = getDb()
    .prepare("SELECT * FROM fixed_blocks WHERE id = ?")
    .get(id) as unknown as FixedBlockRow | undefined;
  return row ? mapFixedBlock(row) : null;
}

export type FixedBlockInput = {
  title: string;
  daysOfWeek?: Weekday[];
  oneOffDate?: string | null;
  startTime: string;
  endTime: string;
  color?: BlockColor;
};

function normalizeBlock(
  daysOfWeek: Weekday[],
  oneOffDate: string | null | undefined,
): { days: Weekday[]; oneOff: string | null; recurring: boolean } {
  if (oneOffDate) return { days: [], oneOff: oneOffDate, recurring: false };
  return { days: daysOfWeek, oneOff: null, recurring: true };
}

export function createFixedBlock(input: FixedBlockInput): FixedBlock {
  const { days, oneOff, recurring } = normalizeBlock(
    input.daysOfWeek ?? [],
    input.oneOffDate,
  );
  if (recurring && days.length === 0) {
    throw new Error("Choisis au moins un jour ou une date unique.");
  }
  if (minutesFromTime(input.endTime) <= minutesFromTime(input.startTime)) {
    throw new Error("L'heure de fin doit être après l'heure de début.");
  }
  const id = crypto.randomUUID();
  getDb()
    .prepare(
      `INSERT INTO fixed_blocks
        (id, title, days_of_week, one_off_date, start_time, end_time, is_recurring, color, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      input.title.trim(),
      JSON.stringify(days),
      oneOff,
      input.startTime,
      input.endTime,
      recurring ? 1 : 0,
      input.color ?? "cobalt",
      nowIso(),
    );
  return getFixedBlock(id)!;
}

export function updateFixedBlock(
  id: string,
  patch: Partial<FixedBlockInput>,
): FixedBlock {
  const current = getFixedBlock(id);
  if (!current) throw new Error("Bloc introuvable.");
  const nextDays = patch.daysOfWeek ?? current.daysOfWeek;
  let nextOneOff =
    patch.oneOffDate !== undefined ? patch.oneOffDate : current.oneOffDate;
  if (patch.daysOfWeek !== undefined && patch.oneOffDate === undefined) {
    nextOneOff = null;
  }
  const { days, oneOff, recurring } = normalizeBlock(nextDays, nextOneOff);
  const startTime = patch.startTime ?? current.startTime;
  const endTime = patch.endTime ?? current.endTime;
  if (minutesFromTime(endTime) <= minutesFromTime(startTime)) {
    throw new Error("L'heure de fin doit être après l'heure de début.");
  }
  if (recurring && days.length === 0) {
    throw new Error("Choisis au moins un jour ou une date unique.");
  }
  getDb()
    .prepare(
      `UPDATE fixed_blocks SET
        title = ?, days_of_week = ?, one_off_date = ?, start_time = ?,
        end_time = ?, is_recurring = ?, color = ?
       WHERE id = ?`,
    )
    .run(
      (patch.title ?? current.title).trim(),
      JSON.stringify(days),
      oneOff,
      startTime,
      endTime,
      recurring ? 1 : 0,
      patch.color ?? current.color,
      id,
    );
  return getFixedBlock(id)!;
}

export function deleteFixedBlock(id: string) {
  getDb().prepare("DELETE FROM fixed_blocks WHERE id = ?").run(id);
}

function mapDeadline(row: DeadlineRow, subtasks: Subtask[]): Deadline {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    dueDate: row.due_date,
    progress: row.progress,
    status: (row.status as DeadlineStatus) || "active",
    createdAt: row.created_at,
    completedAt: row.completed_at,
    subtasks,
  };
}

export function getDeadlines(): Deadline[] {
  const db = getDb();
  const deadlineRows = db
    .prepare("SELECT * FROM deadlines ORDER BY due_date ASC")
    .all() as unknown as DeadlineRow[];
  const subtaskRows = db
    .prepare("SELECT * FROM subtasks ORDER BY sort_order ASC, label ASC")
    .all() as unknown as SubtaskRow[];
  const grouped = new Map<string, Subtask[]>();
  for (const row of subtaskRows) {
    const list = grouped.get(row.deadline_id) ?? [];
    list.push(mapSubtask(row));
    grouped.set(row.deadline_id, list);
  }
  return deadlineRows.map((row) => mapDeadline(row, grouped.get(row.id) ?? []));
}

export function getDeadline(id: string): Deadline | null {
  return getDeadlines().find((deadline) => deadline.id === id) ?? null;
}

export type DeadlineInput = {
  title: string;
  description?: string | null;
  dueDate: string;
  progress?: number;
  subtasks?: string[];
};

export function createDeadline(input: DeadlineInput): Deadline {
  const db = getDb();
  const id = crypto.randomUUID();
  db.prepare(
    `INSERT INTO deadlines
      (id, title, description, due_date, progress, status, created_at, completed_at)
     VALUES (?, ?, ?, ?, ?, 'active', ?, NULL)`,
  ).run(
    id,
    input.title.trim(),
    input.description?.trim() || null,
    input.dueDate,
    input.progress ?? 0,
    nowIso(),
  );
  const subtasks = (input.subtasks ?? []).filter((label) => label.trim().length > 0);
  if (subtasks.length > 0) {
    const insert = db.prepare(
      `INSERT INTO subtasks (id, deadline_id, label, done, sort_order)
       VALUES (?, ?, ?, 0, ?)`,
    );
    subtasks.forEach((label, index) => {
      insert.run(crypto.randomUUID(), id, label.trim(), index);
    });
    recomputeDeadlineProgress(id);
  }
  return getDeadline(id)!;
}

export function updateDeadline(
  id: string,
  patch: Partial<DeadlineInput> & { status?: DeadlineStatus },
): Deadline {
  const current = getDeadline(id);
  if (!current) throw new Error("Échéance introuvable.");
  const status = patch.status ?? current.status;
  const reopening = current.status === "done" && status === "active";
  const progress =
    status === "done"
      ? 100
      : patch.progress !== undefined
        ? Math.max(0, Math.min(100, Math.round(patch.progress)))
        : reopening
          ? 0
          : current.progress;
  const completedAt =
    status === "done" ? current.completedAt ?? nowIso() : null;
  getDb()
    .prepare(
      `UPDATE deadlines SET
        title = ?, description = ?, due_date = ?, progress = ?, status = ?, completed_at = ?
       WHERE id = ?`,
    )
    .run(
      (patch.title ?? current.title).trim(),
      patch.description !== undefined
        ? patch.description?.trim() || null
        : current.description,
      patch.dueDate ?? current.dueDate,
      progress,
      status,
      completedAt,
      id,
    );
  return getDeadline(id)!;
}

export function deleteDeadline(id: string) {
  getDb().prepare("DELETE FROM deadlines WHERE id = ?").run(id);
}

export function recomputeDeadlineProgress(deadlineId: string) {
  const db = getDb();
  const counts = db
    .prepare(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN done = 1 THEN 1 ELSE 0 END) AS done
       FROM subtasks WHERE deadline_id = ?`,
    )
    .get(deadlineId) as { total: number; done: number | null };
  if (counts.total > 0) {
    const progress = Math.round(((counts.done ?? 0) / counts.total) * 100);
    db.prepare("UPDATE deadlines SET progress = ? WHERE id = ?").run(progress, deadlineId);
  }
}

export function addSubtask(deadlineId: string, label: string): Subtask {
  const db = getDb();
  const deadline = getDeadline(deadlineId);
  if (!deadline) throw new Error("Échéance introuvable.");
  const hadSubtasks = deadline.subtasks.length > 0;
  const id = crypto.randomUUID();
  const nextOrder =
    deadline.subtasks.reduce((max, task) => Math.max(max, task.sortOrder), -1) + 1;
  db.prepare(
    `INSERT INTO subtasks (id, deadline_id, label, done, sort_order)
     VALUES (?, ?, ?, 0, ?)`,
  ).run(id, deadlineId, label.trim(), nextOrder);
  if (hadSubtasks || deadline.progress === 0) recomputeDeadlineProgress(deadlineId);
  const row = db
    .prepare("SELECT * FROM subtasks WHERE id = ?")
    .get(id) as unknown as SubtaskRow;
  return mapSubtask(row);
}

export function setSubtaskDone(subtaskId: string, done: boolean) {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM subtasks WHERE id = ?")
    .get(subtaskId) as unknown as SubtaskRow | undefined;
  if (!row) throw new Error("Sous-tâche introuvable.");
  db.prepare("UPDATE subtasks SET done = ? WHERE id = ?").run(done ? 1 : 0, subtaskId);
  recomputeDeadlineProgress(row.deadline_id);
}

export function deleteSubtask(subtaskId: string) {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM subtasks WHERE id = ?")
    .get(subtaskId) as unknown as SubtaskRow | undefined;
  if (!row) return;
  db.prepare("DELETE FROM subtasks WHERE id = ?").run(subtaskId);
  const remaining = db
    .prepare("SELECT COUNT(*) AS n FROM subtasks WHERE deadline_id = ?")
    .get(row.deadline_id) as { n: number };
  if (remaining.n > 0) recomputeDeadlineProgress(row.deadline_id);
}

function mapSkill(row: SkillRow, steps: SkillStep[]): Skill {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    category: (row.category as SkillCategory) || "exploration",
    status: (row.status as SkillStatus) || "en_exploration",
    progress: row.progress,
    contextNote: row.context_note,
    achievements: parseStringArray(row.achievements),
    blockers: parseStringArray(row.blockers),
    sessionCount: row.session_count,
    lastUpdated: row.last_updated,
    createdAt: row.created_at,
    steps,
  };
}

export function getSkills(): Skill[] {
  const db = getDb();
  const skillRows = db
    .prepare("SELECT * FROM skills ORDER BY last_updated DESC, name ASC")
    .all() as unknown as SkillRow[];
  const stepRows = db
    .prepare("SELECT * FROM skill_steps ORDER BY sort_order ASC, label ASC")
    .all() as unknown as SkillStepRow[];
  const grouped = new Map<string, SkillStep[]>();
  for (const row of stepRows) {
    const list = grouped.get(row.skill_id) ?? [];
    list.push(mapSkillStep(row));
    grouped.set(row.skill_id, list);
  }
  return skillRows.map((row) => mapSkill(row, grouped.get(row.id) ?? []));
}

export function getSkill(id: string): Skill | null {
  return getSkills().find((skill) => skill.id === id) ?? null;
}

export type SkillInput = {
  name: string;
  description?: string | null;
  category?: SkillCategory;
  status?: SkillStatus;
  progress?: number;
  contextNote?: string | null;
  achievements?: string[];
  blockers?: string[];
  steps?: string[];
};

export function createSkill(input: SkillInput): Skill {
  const db = getDb();
  const id = crypto.randomUUID();
  const status = input.status ?? "en_exploration";
  const progress = status === "maitrise" ? 100 : Math.max(0, Math.min(100, Math.round(input.progress ?? 0)));
  const timestamp = nowIso();
  db.prepare(
    `INSERT INTO skills
      (id, name, description, category, status, progress, context_note,
       achievements, blockers, session_count, last_updated, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
  ).run(
    id,
    input.name.trim(),
    input.description?.trim() || null,
    input.category ?? "exploration",
    status,
    progress,
    input.contextNote?.trim() || null,
    JSON.stringify((input.achievements ?? []).filter(Boolean)),
    JSON.stringify((input.blockers ?? []).filter(Boolean)),
    timestamp,
    timestamp,
  );
  if (input.steps && input.steps.length > 0) {
    const insert = db.prepare(
      `INSERT INTO skill_steps (id, skill_id, label, done, sort_order)
       VALUES (?, ?, ?, 0, ?)`,
    );
    input.steps
      .filter((label) => label.trim().length > 0)
      .forEach((label, index) => insert.run(crypto.randomUUID(), id, label.trim(), index));
    recomputeSkillProgress(id);
  }
  return getSkill(id)!;
}

export type SkillPatch = {
  name?: string;
  description?: string | null;
  category?: SkillCategory;
  status?: SkillStatus;
  progress?: number;
  contextNote?: string | null;
  achievements?: string[];
  blockers?: string[];
  addAchievement?: string;
  addBlocker?: string;
  removeBlocker?: string;
  addSteps?: string[];
};

export function updateSkill(id: string, patch: SkillPatch): Skill {
  const current = getSkill(id);
  if (!current) throw new Error("Compétence introuvable.");
  const status = patch.status ?? current.status;
  let progress =
    patch.progress !== undefined
      ? Math.max(0, Math.min(100, Math.round(patch.progress)))
      : current.progress;
  if (status === "maitrise") progress = 100;

  let achievements = patch.achievements
    ? patch.achievements.filter((item) => item.trim().length > 0)
    : [...current.achievements];
  if (patch.addAchievement?.trim() && !achievements.includes(patch.addAchievement.trim())) {
    achievements = [...achievements, patch.addAchievement.trim()];
  }

  let blockers = patch.blockers
    ? patch.blockers.filter((item) => item.trim().length > 0)
    : [...current.blockers];
  if (patch.addBlocker?.trim() && !blockers.includes(patch.addBlocker.trim())) {
    blockers = [...blockers, patch.addBlocker.trim()];
  }
  if (patch.removeBlocker) {
    const target = patch.removeBlocker.toLowerCase();
    blockers = blockers.filter((item) => item.toLowerCase() !== target);
  }

  const db = getDb();
  db.prepare(
    `UPDATE skills SET
      name = ?, description = ?, category = ?, status = ?, progress = ?,
      context_note = ?, achievements = ?, blockers = ?, last_updated = ?
     WHERE id = ?`,
  ).run(
    (patch.name ?? current.name).trim(),
    patch.description !== undefined
      ? patch.description?.trim() || null
      : current.description,
    patch.category ?? current.category,
    status,
    progress,
    patch.contextNote !== undefined
      ? patch.contextNote?.trim() || null
      : current.contextNote,
    JSON.stringify(achievements),
    JSON.stringify(blockers),
    nowIso(),
    id,
  );

  if (patch.addSteps && patch.addSteps.length > 0) {
    const hadSteps = current.steps.length > 0;
    const nextOrder =
      current.steps.reduce((max, step) => Math.max(max, step.sortOrder), -1) + 1;
    const insert = db.prepare(
      `INSERT INTO skill_steps (id, skill_id, label, done, sort_order)
       VALUES (?, ?, ?, 0, ?)`,
    );
    patch.addSteps
      .filter((label) => label.trim().length > 0)
      .forEach((label, index) => insert.run(crypto.randomUUID(), id, label.trim(), nextOrder + index));
    if (hadSteps || current.progress === 0) recomputeSkillProgress(id);
  }

  return getSkill(id)!;
}

export function deleteSkill(id: string) {
  getDb().prepare("DELETE FROM skills WHERE id = ?").run(id);
}

export function recomputeSkillProgress(skillId: string) {
  const db = getDb();
  const counts = db
    .prepare(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN done = 1 THEN 1 ELSE 0 END) AS done
       FROM skill_steps WHERE skill_id = ?`,
    )
    .get(skillId) as { total: number; done: number | null };
  if (counts.total > 0) {
    const progress = Math.round(((counts.done ?? 0) / counts.total) * 100);
    db.prepare("UPDATE skills SET progress = ?, last_updated = ? WHERE id = ?").run(
      progress,
      nowIso(),
      skillId,
    );
  }
}

export function addSkillStep(skillId: string, label: string): SkillStep {
  const db = getDb();
  const skill = getSkill(skillId);
  if (!skill) throw new Error("Compétence introuvable.");
  const hadSteps = skill.steps.length > 0;
  const id = crypto.randomUUID();
  const nextOrder =
    skill.steps.reduce((max, step) => Math.max(max, step.sortOrder), -1) + 1;
  db.prepare(
    `INSERT INTO skill_steps (id, skill_id, label, done, sort_order)
     VALUES (?, ?, ?, 0, ?)`,
  ).run(id, skillId, label.trim(), nextOrder);
  db.prepare("UPDATE skills SET last_updated = ? WHERE id = ?").run(nowIso(), skillId);
  if (hadSteps || skill.progress === 0) recomputeSkillProgress(skillId);
  const row = db
    .prepare("SELECT * FROM skill_steps WHERE id = ?")
    .get(id) as unknown as SkillStepRow;
  return mapSkillStep(row);
}

export function setSkillStepDone(stepId: string, done: boolean) {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM skill_steps WHERE id = ?")
    .get(stepId) as unknown as SkillStepRow | undefined;
  if (!row) throw new Error("Étape introuvable.");
  db.prepare("UPDATE skill_steps SET done = ? WHERE id = ?").run(done ? 1 : 0, stepId);
  recomputeSkillProgress(row.skill_id);
}

export function deleteSkillStep(stepId: string) {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM skill_steps WHERE id = ?")
    .get(stepId) as unknown as SkillStepRow | undefined;
  if (!row) return;
  db.prepare("DELETE FROM skill_steps WHERE id = ?").run(stepId);
  const remaining = db
    .prepare("SELECT COUNT(*) AS n FROM skill_steps WHERE skill_id = ?")
    .get(row.skill_id) as { n: number };
  if (remaining.n > 0) recomputeSkillProgress(row.skill_id);
}

export function getSessionLogs(limit = 20): SessionLog[] {
  const rows = getDb()
    .prepare(
      "SELECT * FROM session_logs ORDER BY date DESC, created_at DESC LIMIT ?",
    )
    .all(limit) as unknown as SessionLogRow[];
  return rows.map(mapSessionLog);
}

export function logSession(input: {
  targetType: "deadline" | "skill";
  targetId: string;
  summary: string;
  progressDelta?: string | null;
  energy?: string | null;
  date?: string;
}): SessionLog {
  const db = getDb();
  const settings = getAppSettings();
  const today = getZonedNow(settings.timezone).dateKey;
  let targetName: string | null = null;
  if (input.targetType === "skill") {
    const skill = getSkill(input.targetId);
    if (!skill) throw new Error("Compétence introuvable.");
    targetName = skill.name;
    db.prepare(
      "UPDATE skills SET session_count = session_count + 1, last_updated = ? WHERE id = ?",
    ).run(nowIso(), input.targetId);
  } else {
    const deadline = getDeadline(input.targetId);
    if (!deadline) throw new Error("Échéance introuvable.");
    targetName = deadline.title;
  }
  const id = crypto.randomUUID();
  db.prepare(
    `INSERT INTO session_logs
      (id, date, target_type, target_id, target_name, summary, progress_delta, energy, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.date ?? today,
    input.targetType,
    input.targetId,
    targetName,
    input.summary.trim(),
    input.progressDelta ?? null,
    input.energy ?? null,
    nowIso(),
  );
  const row = db
    .prepare("SELECT * FROM session_logs WHERE id = ?")
    .get(id) as unknown as SessionLogRow;
  return mapSessionLog(row);
}

export function exportAllData(): ExportPayload {
  return {
    exported_at: nowIso(),
    fixed_blocks: getFixedBlocks(),
    deadlines: getDeadlines(),
    skills_and_projects: getSkills(),
    session_logs: getSessionLogs(500),
  };
}

export type Conversation = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
};

export type StoredChatMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  parts: unknown[];
};

export function getLatestConversation(): Conversation | null {
  const row = getDb()
    .prepare("SELECT * FROM conversations ORDER BY updated_at DESC LIMIT 1")
    .get() as
    | { id: string; title: string; created_at: string; updated_at: string }
    | undefined;
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createConversation(title = "Nouvelle conversation"): Conversation {
  const id = crypto.randomUUID();
  const timestamp = nowIso();
  getDb()
    .prepare(
      "INSERT INTO conversations (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)",
    )
    .run(id, title, timestamp, timestamp);
  return { id, title, createdAt: timestamp, updatedAt: timestamp };
}

export function getOrCreateConversation(): Conversation {
  return getLatestConversation() ?? createConversation();
}

export function getConversationMessages(conversationId: string): StoredChatMessage[] {
  const rows = getDb()
    .prepare(
      "SELECT id, role, parts FROM messages WHERE conversation_id = ? ORDER BY created_at ASC",
    )
    .all(conversationId) as { id: string; role: string; parts: string }[];
  return rows.map((row) => ({
    id: row.id,
    role:
      row.role === "assistant"
        ? "assistant"
        : row.role === "system"
          ? "system"
          : "user",
    parts: parseParts(row.parts),
  }));
}

function parseParts(value: string): unknown[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function extractText(parts: unknown[]): string {
  for (const part of parts) {
    if (
      part &&
      typeof part === "object" &&
      "type" in part &&
      (part as { type: unknown }).type === "text" &&
      "text" in part &&
      typeof (part as { text: unknown }).text === "string"
    ) {
      return (part as { text: string }).text;
    }
  }
  return "";
}

export function replaceConversationMessages(
  conversationId: string,
  messages: StoredChatMessage[],
) {
  const db = getDb();
  const conversation = db
    .prepare("SELECT * FROM conversations WHERE id = ?")
    .get(conversationId) as
    | { id: string; title: string }
    | undefined;
  if (!conversation) throw new Error("Conversation introuvable.");
  const firstUser = messages.find((message) => message.role === "user");
  const title = firstUser
    ? extractText(firstUser.parts).replace(/\s+/g, " ").trim().slice(0, 70) ||
      conversation.title
    : conversation.title;

  db.exec("BEGIN");
  try {
    db.prepare("DELETE FROM messages WHERE conversation_id = ?").run(conversationId);
    const insert = db.prepare(
      "INSERT INTO messages (id, conversation_id, role, parts, created_at) VALUES (?, ?, ?, ?, ?)",
    );
    let offset = 0;
    for (const message of messages) {
      insert.run(
        message.id || crypto.randomUUID(),
        conversationId,
        message.role,
        JSON.stringify(message.parts),
        new Date(Date.now() + offset++).toISOString(),
      );
    }
    db.prepare("UPDATE conversations SET title = ?, updated_at = ? WHERE id = ?").run(
      title,
      nowIso(),
      conversationId,
    );
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
