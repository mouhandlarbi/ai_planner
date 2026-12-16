"use server";

import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText } from "ai";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { clearDataTables } from "@/lib/db";
import type { Weekday } from "@/lib/types";
import {
  deadlineCreateSchema,
  deadlineUpdateSchema,
  firstZodError,
  fixedBlockCreateSchema,
  fixedBlockUpdateSchema,
  settingsSchema,
  skillCreateSchema,
  skillUpdateSchema,
  testConnectionSchema,
} from "@/lib/schemas";
import {
  addSkillStep,
  addSubtask,
  createDeadline,
  createFixedBlock,
  createSkill,
  deleteDeadline,
  deleteFixedBlock,
  deleteSkill,
  deleteSkillStep,
  deleteSubtask,
  getAiConfig,
  getSettingsRecord,
  logSession,
  saveSettings,
  setSetting,
  setSkillStepDone,
  setSubtaskDone,
  updateDeadline,
  updateFixedBlock,
  updateSkill,
} from "@/lib/store";

export type ActionResult =
  | { ok: true }
  | { ok: false; error: string };

export type TestResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

function ok(): ActionResult {
  return { ok: true };
}

function fail(error: unknown): ActionResult {
  if (error instanceof z.ZodError) {
    return { ok: false, error: firstZodError(error) };
  }
  if (error instanceof Error) {
    return { ok: false, error: error.message };
  }
  return { ok: false, error: "Une erreur inattendue est survenue." };
}

function refreshAll() {
  revalidatePath("/", "layout");
}

export async function createFixedBlockAction(input: unknown): Promise<ActionResult> {
  try {
    const data = fixedBlockCreateSchema.parse(input);
    createFixedBlock({
      ...data,
      daysOfWeek: data.daysOfWeek as Weekday[] | undefined,
    });
    refreshAll();
    return ok();
  } catch (error) {
    return fail(error);
  }
}

export async function updateFixedBlockAction(input: unknown): Promise<ActionResult> {
  try {
    const { id, ...patch } = fixedBlockUpdateSchema.parse(input);
    updateFixedBlock(id, {
      ...patch,
      daysOfWeek: patch.daysOfWeek as Weekday[] | undefined,
    });
    refreshAll();
    return ok();
  } catch (error) {
    return fail(error);
  }
}

export async function deleteFixedBlockAction(id: string): Promise<ActionResult> {
  try {
    deleteFixedBlock(id);
    refreshAll();
    return ok();
  } catch (error) {
    return fail(error);
  }
}

export async function createDeadlineAction(input: unknown): Promise<ActionResult> {
  try {
    const data = deadlineCreateSchema.parse(input);
    createDeadline(data);
    refreshAll();
    return ok();
  } catch (error) {
    return fail(error);
  }
}

export async function updateDeadlineAction(input: unknown): Promise<ActionResult> {
  try {
    const { id, ...patch } = deadlineUpdateSchema.parse(input);
    updateDeadline(id, patch);
    refreshAll();
    return ok();
  } catch (error) {
    return fail(error);
  }
}

export async function deleteDeadlineAction(id: string): Promise<ActionResult> {
  try {
    deleteDeadline(id);
    refreshAll();
    return ok();
  } catch (error) {
    return fail(error);
  }
}

const toggleSchema = z.object({
  id: z.string().min(1),
  done: z.boolean(),
});

export async function toggleSubtaskAction(input: unknown): Promise<ActionResult> {
  try {
    const { id, done } = toggleSchema.parse(input);
    setSubtaskDone(id, done);
    refreshAll();
    return ok();
  } catch (error) {
    return fail(error);
  }
}

export async function addSubtaskAction(input: unknown): Promise<ActionResult> {
  try {
    const data = z
      .object({
        deadlineId: z.string().min(1),
        label: z.string().trim().min(1, "Écris la sous-tâche.").max(300),
      })
      .parse(input);
    addSubtask(data.deadlineId, data.label);
    refreshAll();
    return ok();
  } catch (error) {
    return fail(error);
  }
}

export async function deleteSubtaskAction(id: string): Promise<ActionResult> {
  try {
    deleteSubtask(id);
    refreshAll();
    return ok();
  } catch (error) {
    return fail(error);
  }
}

export async function createSkillAction(input: unknown): Promise<ActionResult> {
  try {
    const data = skillCreateSchema.parse(input);
    createSkill(data);
    refreshAll();
    return ok();
  } catch (error) {
    return fail(error);
  }
}

export async function updateSkillAction(input: unknown): Promise<ActionResult> {
  try {
    const { id, ...patch } = skillUpdateSchema.parse(input);
    updateSkill(id, patch);
    refreshAll();
    return ok();
  } catch (error) {
    return fail(error);
  }
}

export async function deleteSkillAction(id: string): Promise<ActionResult> {
  try {
    deleteSkill(id);
    refreshAll();
    return ok();
  } catch (error) {
    return fail(error);
  }
}

export async function toggleSkillStepAction(input: unknown): Promise<ActionResult> {
  try {
    const { id, done } = toggleSchema.parse(input);
    setSkillStepDone(id, done);
    refreshAll();
    return ok();
  } catch (error) {
    return fail(error);
  }
}

export async function addSkillStepAction(input: unknown): Promise<ActionResult> {
  try {
    const data = z
      .object({
        skillId: z.string().min(1),
        label: z.string().trim().min(1, "Écris l'étape.").max(300),
      })
      .parse(input);
    addSkillStep(data.skillId, data.label);
    refreshAll();
    return ok();
  } catch (error) {
    return fail(error);
  }
}

export async function deleteSkillStepAction(id: string): Promise<ActionResult> {
  try {
    deleteSkillStep(id);
    refreshAll();
    return ok();
  } catch (error) {
    return fail(error);
  }
}

export async function saveSettingsAction(input: unknown): Promise<ActionResult> {
  try {
    const data = settingsSchema.parse(input);
    saveSettings(data);
    if (data.timezone) setSetting("timezone_detected", "1");
    refreshAll();
    return ok();
  } catch (error) {
    return fail(error);
  }
}

export async function testConnectionAction(input: unknown): Promise<TestResult> {
  let providedKey: string | undefined;
  try {
    const data = testConnectionSchema.parse(input ?? {});
    providedKey = data.apiKey?.trim() || undefined;
    const config = getAiConfig();
    const apiKey = providedKey || config.apiKey;
    const model = data.model?.trim() || config.model;
    if (!apiKey) {
      return {
        ok: false,
        error: "Ajoute une clé Gemini dans les réglages ou dans .env.local.",
      };
    }
    const google = createGoogleGenerativeAI({ apiKey });
    const result = await generateText({
      model: google(model),
      prompt: "Réponds uniquement par le mot : OK",
      maxOutputTokens: 12,
      temperature: 0,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(25_000),
    });
    const sample = result.text.trim().slice(0, 40) || "OK";
    return { ok: true, message: sample };
  } catch (error) {
    const raw =
      error instanceof Error ? error.message : "La connexion a échoué.";
    const config = getAiConfig();
    const secrets = [config.apiKey, providedKey].filter(
      (value): value is string => Boolean(value && value.length > 3),
    );
    const safe = secrets.reduce(
      (text, secret) => text.split(secret).join("•••"),
      raw,
    );
    return {
      ok: false,
      error: safe.length > 320 ? `${safe.slice(0, 317)}…` : safe,
    };
  }
}

export async function clearDataAction(): Promise<ActionResult> {
  try {
    clearDataTables();
    refreshAll();
    return ok();
  } catch (error) {
    return fail(error);
  }
}

export async function syncTimezoneAction(timezone: string): Promise<ActionResult> {
  try {
    if (getSettingsRecord().timezone_detected) return ok();
    const parsed = z.string().min(1).max(100).parse(timezone);
    try {
      new Intl.DateTimeFormat("fr-FR", { timeZone: parsed });
    } catch {
      return { ok: false, error: "Fuseau horaire inconnu." };
    }
    saveSettings({ timezone: parsed });
    setSetting("timezone_detected", "1");
    refreshAll();
    return ok();
  } catch (error) {
    return fail(error);
  }
}

export async function logSessionAction(input: unknown): Promise<ActionResult> {
  try {
    const data = z
      .object({
        targetType: z.enum(["deadline", "skill"]),
        targetId: z.string().min(1),
        summary: z.string().trim().min(1).max(1000),
        progressDelta: z.string().max(60).optional(),
        energy: z.string().max(40).optional(),
      })
      .parse(input);
    logSession(data);
    refreshAll();
    return ok();
  } catch (error) {
    return fail(error);
  }
}


