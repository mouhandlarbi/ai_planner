import { z } from "zod";

export const timeString = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Heure attendue au format HH:MM.");

export const dateKeyString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date attendue au format AAAA-MM-JJ.");

export const dateTimeLocalString = z
  .string()
  .regex(
    /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/,
    "Date et heure attendues au format AAAA-MM-JJTHH:MM.",
  );

export const weekdaySchema = z.number().int().min(1).max(7);

export const blockColorSchema = z.enum([
  "cobalt",
  "green",
  "amber",
  "violet",
  "signal",
  "slate",
]);

export const skillStatusSchema = z.enum([
  "en_exploration",
  "favori",
  "en_pause_archive",
  "maitrise",
]);

export const skillCategorySchema = z.enum(["exploration", "projet"]);

export const deadlineStatusSchema = z.enum(["active", "done"]);

export const stringListSchema = z
  .array(z.string().trim().min(1).max(400))
  .max(60)
  .optional();

const fixedBlockFields = z.object({
  title: z.string().trim().min(1, "Donne un titre au bloc.").max(140),
  daysOfWeek: z.array(weekdaySchema).max(7).optional(),
  oneOffDate: dateKeyString.nullable().optional(),
  startTime: timeString,
  endTime: timeString,
  color: blockColorSchema.optional(),
});

export const fixedBlockCreateSchema = fixedBlockFields;
export const fixedBlockUpdateSchema = fixedBlockFields.partial().extend({
  id: z.string().min(1),
});

export const deadlineCreateSchema = z.object({
  title: z.string().trim().min(1, "Donne un titre à l'échéance.").max(160),
  description: z.string().max(2000).nullable().optional(),
  dueDate: dateTimeLocalString,
  progress: z.number().int().min(0).max(100).optional(),
  subtasks: z
    .array(z.string().trim().min(1).max(300))
    .max(40)
    .optional(),
});

export const deadlineUpdateSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().trim().min(1).max(160).optional(),
    description: z.string().max(2000).nullable().optional(),
    dueDate: dateTimeLocalString.optional(),
    progress: z.number().int().min(0).max(100).optional(),
    status: deadlineStatusSchema.optional(),
  })
  .strict();

export const skillCreateSchema = z.object({
  name: z.string().trim().min(1, "Donne un nom à la compétence.").max(160),
  description: z.string().max(2000).nullable().optional(),
  category: skillCategorySchema.optional(),
  status: skillStatusSchema.optional(),
  progress: z.number().int().min(0).max(100).optional(),
  contextNote: z.string().max(500).nullable().optional(),
  achievements: stringListSchema,
  blockers: stringListSchema,
  steps: z.array(z.string().trim().min(1).max(300)).max(40).optional(),
});

export const skillUpdateSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(160).optional(),
  description: z.string().max(2000).nullable().optional(),
  category: skillCategorySchema.optional(),
  status: skillStatusSchema.optional(),
  progress: z.number().int().min(0).max(100).optional(),
  contextNote: z.string().max(500).nullable().optional(),
  achievements: stringListSchema,
  blockers: stringListSchema,
  addAchievement: z.string().trim().min(1).max(400).optional(),
  addBlocker: z.string().trim().min(1).max(400).optional(),
  removeBlocker: z.string().trim().min(1).max(400).optional(),
  addSteps: z.array(z.string().trim().min(1).max(300)).max(40).optional(),
});

export const settingsSchema = z.object({
  timezone: z.string().min(1).max(100).optional(),
  dayEnd: timeString.optional(),
  model: z.string().trim().min(1).max(140).optional(),
  apiKey: z.string().max(600).optional(),
});

export const testConnectionSchema = z.object({
  apiKey: z.string().max(600).optional(),
  model: z.string().trim().min(1).max(140).optional(),
});

export const chatMessagesSchema = z.object({
  conversationId: z.string().min(1),
  messages: z.array(
    z.object({
      id: z.string().min(1),
      role: z.enum(["user", "assistant", "system"]),
      parts: z.array(z.unknown()),
    }),
  ),
});

export function firstZodError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Les données envoyées sont invalides.";
}
