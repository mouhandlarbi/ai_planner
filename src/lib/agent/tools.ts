import { tool } from "ai";
import { z } from "zod";
import { buildAgentContext } from "@/lib/agent/context";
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
  logSession,
  setSkillStepDone,
  setSubtaskDone,
  updateDeadline,
  updateFixedBlock,
  updateSkill,
} from "@/lib/store";
import {
  blockColorSchema,
  dateKeyString,
  dateTimeLocalString,
  deadlineStatusSchema,
  skillCategorySchema,
  skillStatusSchema,
  timeString,
  weekdaySchema,
} from "@/lib/schemas";
import type { Weekday } from "@/lib/types";

function ok(message: string, id?: string) {
  return { ok: true as const, message, id };
}

function ko(error: unknown) {
  return {
    ok: false as const,
    error:
      error instanceof Error
        ? error.message
        : "L'action n'a pas pu être réalisée.",
  };
}

export const agentTools = {
  get_context: tool({
    description:
      "Relit l'état complet et à jour de la base : heure, disponibilité, blocs fixes, échéances, compétences et dernières sessions. À utiliser pour revérifier après une modification.",
    inputSchema: z.object({}),
    execute: async () => {
      return { context: buildAgentContext() };
    },
  }),

  create_fixed_block: tool({
    description:
      "Crée un bloc fixe : engagement récurrent (jours de la semaine) ou rendez-vous ponctuel (date unique). Les jours vont de 1=lundi à 7=dimanche. Heures au format HH:MM.",
    inputSchema: z.object({
      title: z.string().min(1).max(140),
      days: z
        .array(weekdaySchema)
        .optional()
        .describe("Jours récurrents, 1=lundi … 7=dimanche."),
      date: dateKeyString
        .optional()
        .describe("Date unique AAAA-MM-JJ pour un rendez-vous ponctuel."),
      start_time: timeString,
      end_time: timeString,
      color: blockColorSchema.optional(),
    }),
    execute: async ({ title, days, date, start_time, end_time, color }) => {
      try {
        const block = createFixedBlock({
          title,
          daysOfWeek: days as Weekday[] | undefined,
          oneOffDate: date ?? null,
          startTime: start_time,
          endTime: end_time,
          color,
        });
        return ok(`Bloc fixe « ${block.title} » enregistré.`, block.id);
      } catch (error) {
        return ko(error);
      }
    },
  }),

  update_fixed_block: tool({
    description:
      "Modifie un bloc fixe existant. Utilise l'identifiant du contexte. Pour rendre un bloc récurrent, fournis days. Pour en faire un rendez-vous unique, fournis date.",
    inputSchema: z.object({
      id: z.string().min(1),
      title: z.string().min(1).max(140).optional(),
      days: z.array(weekdaySchema).optional(),
      date: dateKeyString.nullable().optional(),
      start_time: timeString.optional(),
      end_time: timeString.optional(),
      color: blockColorSchema.optional(),
    }),
    execute: async ({ id, title, days, date, start_time, end_time, color }) => {
      try {
        const block = updateFixedBlock(id, {
          title,
          daysOfWeek: days as Weekday[] | undefined,
          oneOffDate: date,
          startTime: start_time,
          endTime: end_time,
          color,
        });
        return ok(`Bloc fixe « ${block.title} » mis à jour.`, block.id);
      } catch (error) {
        return ko(error);
      }
    },
  }),

  delete_fixed_block: tool({
    description:
      "Supprime un bloc fixe. N'utilise cet outil qu'après une confirmation explicite de l'utilisateur.",
    inputSchema: z.object({ id: z.string().min(1) }),
    execute: async ({ id }) => {
      try {
        deleteFixedBlock(id);
        return ok("Bloc fixe supprimé.");
      } catch (error) {
        return ko(error);
      }
    },
  }),

  create_deadline: tool({
    description:
      "Crée une échéance souple avec une date butoir, sans créneau horaire imposé. Tu peux fournir des sous-tâches initiales.",
    inputSchema: z.object({
      title: z.string().min(1).max(160),
      description: z.string().max(2000).optional(),
      due_date: dateTimeLocalString.describe("Date butoir AAAA-MM-JJTHH:MM."),
      progress: z.number().int().min(0).max(100).optional(),
      subtasks: z.array(z.string().min(1).max(300)).max(40).optional(),
    }),
    execute: async ({ title, description, due_date, progress, subtasks }) => {
      try {
        const deadline = createDeadline({
          title,
          description: description ?? null,
          dueDate: due_date,
          progress,
          subtasks,
        });
        return ok(`Échéance « ${deadline.title} » créée.`, deadline.id);
      } catch (error) {
        return ko(error);
      }
    },
  }),

  update_deadline: tool({
    description:
      "Modifie une échéance : titre, date butoir, avancement ou statut (active/done). Utilise l'identifiant du contexte.",
    inputSchema: z.object({
      id: z.string().min(1),
      title: z.string().min(1).max(160).optional(),
      description: z.string().max(2000).nullable().optional(),
      due_date: dateTimeLocalString.optional(),
      progress: z.number().int().min(0).max(100).optional(),
      status: deadlineStatusSchema.optional(),
    }),
    execute: async ({ id, title, description, due_date, progress, status }) => {
      try {
        const deadline = updateDeadline(id, {
          title,
          description,
          dueDate: due_date,
          progress,
          status,
        });
        return ok(`Échéance « ${deadline.title} » mise à jour.`, deadline.id);
      } catch (error) {
        return ko(error);
      }
    },
  }),

  delete_deadline: tool({
    description:
      "Supprime une échéance et ses sous-tâches. N'utilise cet outil qu'après une confirmation explicite.",
    inputSchema: z.object({ id: z.string().min(1) }),
    execute: async ({ id }) => {
      try {
        deleteDeadline(id);
        return ok("Échéance supprimée.");
      } catch (error) {
        return ko(error);
      }
    },
  }),

  add_subtask: tool({
    description: "Ajoute une sous-tâche à une échéance existante.",
    inputSchema: z.object({
      deadline_id: z.string().min(1),
      label: z.string().min(1).max(300),
    }),
    execute: async ({ deadline_id, label }) => {
      try {
        const subtask = addSubtask(deadline_id, label);
        return ok(`Sous-tâche « ${subtask.label} » ajoutée.`, subtask.id);
      } catch (error) {
        return ko(error);
      }
    },
  }),

  toggle_subtask: tool({
    description:
      "Coche ou décoche une sous-tâche. Le pourcentage d'avancement de l'échéance est recalculé automatiquement.",
    inputSchema: z.object({
      subtask_id: z.string().min(1),
      done: z.boolean(),
    }),
    execute: async ({ subtask_id, done }) => {
      try {
        setSubtaskDone(subtask_id, done);
        return ok(done ? "Sous-tâche cochée." : "Sous-tâche décochée.");
      } catch (error) {
        return ko(error);
      }
    },
  }),

  delete_subtask: tool({
    description:
      "Supprime une sous-tâche. N'utilise cet outil qu'après une confirmation explicite.",
    inputSchema: z.object({ subtask_id: z.string().min(1) }),
    execute: async ({ subtask_id }) => {
      try {
        deleteSubtask(subtask_id);
        return ok("Sous-tâche supprimée.");
      } catch (error) {
        return ko(error);
      }
    },
  }),

  create_skill: tool({
    description:
      "Crée une compétence ou un projet. Catégorie exploration pour le radar, projet pour le plan de carrière. Statuts : en_exploration, favori, en_pause_archive, maitrise.",
    inputSchema: z.object({
      name: z.string().min(1).max(160),
      description: z.string().max(2000).optional(),
      category: skillCategorySchema.optional(),
      status: skillStatusSchema.optional(),
      progress: z.number().int().min(0).max(100).optional(),
      context_note: z.string().max(500).optional(),
      achievements: z.array(z.string().min(1).max(400)).max(60).optional(),
      blockers: z.array(z.string().min(1).max(400)).max(60).optional(),
      steps: z.array(z.string().min(1).max(300)).max(40).optional(),
    }),
    execute: async ({
      name,
      description,
      category,
      status,
      progress,
      context_note,
      achievements,
      blockers,
      steps,
    }) => {
      try {
        const skill = createSkill({
          name,
          description: description ?? null,
          category,
          status,
          progress,
          contextNote: context_note ?? null,
          achievements,
          blockers,
          steps,
        });
        return ok(`« ${skill.name} » ajouté.`, skill.id);
      } catch (error) {
        return ko(error);
      }
    },
  }),

  update_skill: tool({
    description:
      "Modifie une compétence ou un projet : statut, progression, note de contexte, réalisations, blocages, micro-étapes. Utilise l'identifiant du contexte.",
    inputSchema: z.object({
      id: z.string().min(1),
      name: z.string().min(1).max(160).optional(),
      description: z.string().max(2000).nullable().optional(),
      category: skillCategorySchema.optional(),
      status: skillStatusSchema.optional(),
      progress: z.number().int().min(0).max(100).optional(),
      context_note: z.string().max(500).nullable().optional(),
      achievements: z.array(z.string().min(1).max(400)).max(60).optional(),
      blockers: z.array(z.string().min(1).max(400)).max(60).optional(),
      add_achievement: z.string().min(1).max(400).optional(),
      add_blocker: z.string().min(1).max(400).optional(),
      remove_blocker: z.string().min(1).max(400).optional(),
      add_steps: z.array(z.string().min(1).max(300)).max(40).optional(),
    }),
    execute: async ({
      id,
      name,
      description,
      category,
      status,
      progress,
      context_note,
      achievements,
      blockers,
      add_achievement,
      add_blocker,
      remove_blocker,
      add_steps,
    }) => {
      try {
        const skill = updateSkill(id, {
          name,
          description,
          category,
          status,
          progress,
          contextNote: context_note,
          achievements,
          blockers,
          addAchievement: add_achievement,
          addBlocker: add_blocker,
          removeBlocker: remove_blocker,
          addSteps: add_steps,
        });
        return ok(`« ${skill.name} » mis à jour.`, skill.id);
      } catch (error) {
        return ko(error);
      }
    },
  }),

  delete_skill: tool({
    description:
      "Supprime une compétence et ses micro-étapes. N'utilise cet outil qu'après une confirmation explicite.",
    inputSchema: z.object({ id: z.string().min(1) }),
    execute: async ({ id }) => {
      try {
        deleteSkill(id);
        return ok("Compétence supprimée.");
      } catch (error) {
        return ko(error);
      }
    },
  }),

  add_skill_step: tool({
    description: "Ajoute une micro-étape à un projet ou une compétence.",
    inputSchema: z.object({
      skill_id: z.string().min(1),
      label: z.string().min(1).max(300),
    }),
    execute: async ({ skill_id, label }) => {
      try {
        const step = addSkillStep(skill_id, label);
        return ok(`Étape « ${step.label} » ajoutée.`, step.id);
      } catch (error) {
        return ko(error);
      }
    },
  }),

  toggle_skill_step: tool({
    description:
      "Coche ou décoche une micro-étape. La progression du projet est recalculée automatiquement.",
    inputSchema: z.object({
      step_id: z.string().min(1),
      done: z.boolean(),
    }),
    execute: async ({ step_id, done }) => {
      try {
        setSkillStepDone(step_id, done);
        return ok(done ? "Étape cochée." : "Étape décochée.");
      } catch (error) {
        return ko(error);
      }
    },
  }),

  delete_skill_step: tool({
    description:
      "Supprime une micro-étape. N'utilise cet outil qu'après une confirmation explicite.",
    inputSchema: z.object({ step_id: z.string().min(1) }),
    execute: async ({ step_id }) => {
      try {
        deleteSkillStep(step_id);
        return ok("Étape supprimée.");
      } catch (error) {
        return ko(error);
      }
    },
  }),

  log_session: tool({
    description:
      "Enregistre une session de travail ou d'apprentissage terminée, avec un résumé et éventuellement le delta de progression et l'énergie. Incrémente le compteur de sessions de la compétence.",
    inputSchema: z.object({
      target_type: z.enum(["deadline", "skill"]),
      target_id: z.string().min(1),
      summary: z.string().min(1).max(1000),
      progress_delta: z.string().max(60).optional(),
      energy: z.enum(["basse", "moyenne", "haute"]).optional(),
    }),
    execute: async ({ target_type, target_id, summary, progress_delta, energy }) => {
      try {
        const log = logSession({
          targetType: target_type,
          targetId: target_id,
          summary,
          progressDelta: progress_delta ?? null,
          energy: energy ?? null,
        });
        return ok(`Session enregistrée pour « ${log.targetName ?? "cet élément"} ».`, log.id);
      } catch (error) {
        return ko(error);
      }
    },
  }),
};

export type AgentTools = typeof agentTools;
