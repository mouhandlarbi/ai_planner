export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type BlockColor =
  | "cobalt"
  | "green"
  | "amber"
  | "violet"
  | "signal"
  | "slate";

export type FixedBlock = {
  id: string;
  title: string;
  daysOfWeek: Weekday[];
  oneOffDate: string | null;
  startTime: string;
  endTime: string;
  isRecurring: boolean;
  color: BlockColor;
  createdAt: string;
};

export type Subtask = {
  id: string;
  deadlineId: string;
  label: string;
  done: boolean;
  sortOrder: number;
};

export type DeadlineStatus = "active" | "done";

export type Deadline = {
  id: string;
  title: string;
  description: string | null;
  dueDate: string;
  progress: number;
  status: DeadlineStatus;
  createdAt: string;
  completedAt: string | null;
  subtasks: Subtask[];
};

export type SkillStatus =
  | "en_exploration"
  | "favori"
  | "en_pause_archive"
  | "maitrise";

export type SkillCategory = "exploration" | "projet";

export type SkillStep = {
  id: string;
  skillId: string;
  label: string;
  done: boolean;
  sortOrder: number;
};

export type Skill = {
  id: string;
  name: string;
  description: string | null;
  category: SkillCategory;
  status: SkillStatus;
  progress: number;
  contextNote: string | null;
  achievements: string[];
  blockers: string[];
  sessionCount: number;
  lastUpdated: string;
  createdAt: string;
  steps: SkillStep[];
};

export type SessionLog = {
  id: string;
  date: string;
  targetType: "deadline" | "skill";
  targetId: string | null;
  targetName: string | null;
  summary: string;
  progressDelta: string | null;
  energy: string | null;
  createdAt: string;
};

export type AppSettings = {
  timezone: string;
  dayEnd: string;
  model: string;
};

export type PublicAiConfig = {
  hasKey: boolean;
  keySource: "settings" | "env" | "none";
  keyHint: string | null;
  model: string;
};

export type ExportPayload = {
  exported_at: string;
  fixed_blocks: FixedBlock[];
  deadlines: Deadline[];
  skills_and_projects: Skill[];
  session_logs: SessionLog[];
};

export const DAY_LABELS: Record<Weekday, string> = {
  1: "lundi",
  2: "mardi",
  3: "mercredi",
  4: "jeudi",
  5: "vendredi",
  6: "samedi",
  7: "dimanche",
};

export const DAY_SHORT: Record<Weekday, string> = {
  1: "lun",
  2: "mar",
  3: "mer",
  4: "jeu",
  5: "ven",
  6: "sam",
  7: "dim",
};

export const STATUS_LABELS: Record<SkillStatus, string> = {
  en_exploration: "En exploration",
  favori: "Favori",
  en_pause_archive: "En pause",
  maitrise: "Maîtrise",
};

export const CATEGORY_LABELS: Record<SkillCategory, string> = {
  exploration: "Exploration",
  projet: "Projet",
};

export const BLOCK_COLOR_LABELS: Record<BlockColor, string> = {
  cobalt: "Bleu",
  green: "Vert",
  amber: "Ambre",
  violet: "Violet",
  signal: "Orange",
  slate: "Ardoise",
};
