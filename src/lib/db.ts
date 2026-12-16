import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { addDaysToDateKey, getZonedNow } from "@/lib/time";

const DB_PATH =
  process.env.AIPLANNER_DB_PATH || path.join(process.cwd(), "data", "aiplanner.db");

const DEFAULT_TIMEZONE = process.env.AIPLANNER_TIMEZONE || "Africa/Casablanca";
const DEFAULT_MODEL = "gemini-3.1-flash-lite";

type GlobalWithDb = typeof globalThis & { __elanDb?: DatabaseSync };

function migrate(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS fixed_blocks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      days_of_week TEXT NOT NULL DEFAULT '[]',
      one_off_date TEXT,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      is_recurring INTEGER NOT NULL DEFAULT 1,
      color TEXT NOT NULL DEFAULT 'cobalt',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS deadlines (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      due_date TEXT NOT NULL,
      progress INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL,
      completed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS subtasks (
      id TEXT PRIMARY KEY,
      deadline_id TEXT NOT NULL REFERENCES deadlines(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      done INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS skills (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      category TEXT NOT NULL DEFAULT 'exploration',
      status TEXT NOT NULL DEFAULT 'en_exploration',
      progress INTEGER NOT NULL DEFAULT 0,
      context_note TEXT,
      achievements TEXT NOT NULL DEFAULT '[]',
      blockers TEXT NOT NULL DEFAULT '[]',
      session_count INTEGER NOT NULL DEFAULT 0,
      last_updated TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS skill_steps (
      id TEXT PRIMARY KEY,
      skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      done INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS session_logs (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT,
      target_name TEXT,
      summary TEXT NOT NULL,
      progress_delta TEXT,
      energy TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT 'Nouvelle conversation',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      parts TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_subtasks_deadline ON subtasks(deadline_id);
    CREATE INDEX IF NOT EXISTS idx_steps_skill ON skill_steps(skill_id);
    CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);
    CREATE INDEX IF NOT EXISTS idx_logs_date ON session_logs(date);
  `);
}

function seed(db: DatabaseSync) {
  const seeded = db
    .prepare("SELECT value FROM settings WHERE key = 'seeded'")
    .get() as { value?: string } | undefined;
  if (seeded?.value) return;

  const insertSetting = db.prepare(
    "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
  );
  insertSetting.run("timezone", DEFAULT_TIMEZONE);
  insertSetting.run("day_end", "23:00");
  insertSetting.run("model", DEFAULT_MODEL);

  const blockCount = db.prepare("SELECT COUNT(*) AS n FROM fixed_blocks").get() as {
    n: number;
  };
  if (blockCount.n === 0) {
    const now = getZonedNow(DEFAULT_TIMEZONE);
    const today = now.dateKey;
    const iso = (daysAgo: number) =>
      new Date(Date.now() - daysAgo * 86_400_000).toISOString();
    const nowIso = new Date().toISOString();
    const insertBlock = db.prepare(`
      INSERT INTO fixed_blocks
        (id, title, days_of_week, one_off_date, start_time, end_time, is_recurring, color, created_at)
      VALUES (?, ?, ?, NULL, ?, ?, 1, ?, ?)
    `);
    insertBlock.run(
      crypto.randomUUID(),
      "Travail",
      JSON.stringify([5, 6]),
      "08:30",
      "17:00",
      "cobalt",
      nowIso,
    );
    insertBlock.run(
      crypto.randomUUID(),
      "Yoga",
      JSON.stringify([2]),
      "07:00",
      "08:00",
      "green",
      nowIso,
    );
    insertBlock.run(
      crypto.randomUUID(),
      "Cours particuliers",
      JSON.stringify([3]),
      "18:00",
      "19:30",
      "violet",
      nowIso,
    );

    const insertDeadline = db.prepare(`
      INSERT INTO deadlines
        (id, title, description, due_date, progress, status, created_at, completed_at)
      VALUES (?, ?, ?, ?, ?, 'active', ?, NULL)
    `);
    const insertSubtask = db.prepare(`
      INSERT INTO subtasks (id, deadline_id, label, done, sort_order)
      VALUES (?, ?, ?, ?, ?)
    `);

    const deadline1 = crypto.randomUUID();
    insertDeadline.run(
      deadline1,
      "Préparer le support de cours",
      "Le support du prochain cours : plan, exercices et diapositives.",
      `${addDaysToDateKey(today, 2)}T08:00`,
      40,
      nowIso,
    );
    insertSubtask.run(crypto.randomUUID(), deadline1, "Rédiger le plan", 1, 0);
    insertSubtask.run(crypto.randomUUID(), deadline1, "Créer les exercices", 0, 1);
    insertSubtask.run(crypto.randomUUID(), deadline1, "Relire les diapositives", 0, 2);

    const deadline2 = crypto.randomUUID();
    insertDeadline.run(
      deadline2,
      "Rendre le corrigé de probabilités",
      null,
      `${addDaysToDateKey(today, 5)}T18:00`,
      10,
      nowIso,
    );
    insertSubtask.run(crypto.randomUUID(), deadline2, "Refaire les calculs", 0, 0);
    insertSubtask.run(crypto.randomUUID(), deadline2, "Mettre en page", 0, 1);

    const insertSkill = db.prepare(`
      INSERT INTO skills
        (id, name, description, category, status, progress, context_note,
         achievements, blockers, session_count, last_updated, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertStep = db.prepare(`
      INSERT INTO skill_steps (id, skill_id, label, done, sort_order)
      VALUES (?, ?, ?, ?, ?)
    `);

    insertSkill.run(
      crypto.randomUUID(),
      "Automatisation n8n",
      "Relier des outils entre eux et déclencher des workflows sans code.",
      "exploration",
      "en_exploration",
      75,
      "Vidéo YouTube de 3 h · 2 h 15 visionnées",
      JSON.stringify(["Premier workflow webhook fonctionnel"]),
      JSON.stringify(["Gestion des erreurs dans les boucles"]),
      1,
      iso(1),
      iso(1),
    );

    const pythonId = crypto.randomUUID();
    insertSkill.run(
      pythonId,
      "Python pour l'automatisation",
      "Écrire de petits scripts utiles au quotidien.",
      "projet",
      "favori",
      35,
      "Parcours de 12 chapitres",
      JSON.stringify(["Premier script de sauvegarde"]),
      JSON.stringify(["Les décorateurs"]),
      4,
      iso(3),
      iso(30),
    );
    insertStep.run(crypto.randomUUID(), pythonId, "Installer l'environnement", 1, 0);
    insertStep.run(crypto.randomUUID(), pythonId, "Manipuler des fichiers", 1, 1);
    insertStep.run(crypto.randomUUID(), pythonId, "Appeler une API", 0, 2);
    insertStep.run(crypto.randomUUID(), pythonId, "Planifier un script", 0, 3);

    insertSkill.run(
      crypto.randomUUID(),
      "Design d'interfaces",
      null,
      "exploration",
      "en_pause_archive",
      20,
      "Article + tutoriel Figma",
      JSON.stringify(["Audit d'une application"]),
      JSON.stringify(["Hiérarchie typographique"]),
      2,
      iso(10),
      iso(60),
    );

    insertSkill.run(
      crypto.randomUUID(),
      "SQL",
      null,
      "exploration",
      "maitrise",
      100,
      "Cours terminé + projet personnel",
      JSON.stringify(["Jointures et agrégations", "Modélisation d'une base"]),
      JSON.stringify([]),
      6,
      iso(20),
      iso(180),
    );

    const insertLog = db.prepare(`
      INSERT INTO session_logs
        (id, date, target_type, target_id, target_name, summary, progress_delta, energy, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)
    `);
    insertLog.run(
      crypto.randomUUID(),
      addDaysToDateKey(today, -1),
      "skill",
      null,
      "Automatisation n8n",
      "Visionnage de 75 % de la vidéo n8n + test d'un workflow",
      "+75 %",
      iso(1),
    );
    insertLog.run(
      crypto.randomUUID(),
      addDaysToDateKey(today, -3),
      "skill",
      pythonId,
      "Python pour l'automatisation",
      "Chapitre 3 : manipulation de fichiers terminé",
      "+15 %",
      iso(3),
    );
    insertLog.run(
      crypto.randomUUID(),
      addDaysToDateKey(today, -10),
      "skill",
      null,
      "Design d'interfaces",
      "Audit de l'application de notes",
      "+20 %",
      iso(10),
    );
  }

  db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('seeded', '1')").run();
}

export function getDb(): DatabaseSync {
  const globalWithDb = globalThis as GlobalWithDb;
  if (globalWithDb.__elanDb) return globalWithDb.__elanDb;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");
  migrate(db);
  seed(db);
  globalWithDb.__elanDb = db;
  return db;
}

export function getDbPath() {
  return DB_PATH;
}

export function clearDataTables() {
  const db = getDb();
  db.exec(`
    DELETE FROM messages;
    DELETE FROM conversations;
    DELETE FROM session_logs;
    DELETE FROM skill_steps;
    DELETE FROM skills;
    DELETE FROM subtasks;
    DELETE FROM deadlines;
    DELETE FROM fixed_blocks;
  `);
}
