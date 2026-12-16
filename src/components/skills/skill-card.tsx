"use client";

import {
  Check,
  ChevronDown,
  Lightbulb,
  Pencil,
  Plus,
  Sparkles,
  StickyNote,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { StatusChip, statusTone } from "@/components/ui/chip";
import { Progress } from "@/components/ui/progress";
import {
  addSkillStepAction,
  deleteSkillAction,
  deleteSkillStepAction,
  toggleSkillStepAction,
  updateSkillAction,
} from "@/lib/actions";
import { runAction } from "@/lib/client-action";
import { STATUS_LABELS, type Skill, type SkillStatus, type SkillStep } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { SkillModalState } from "./skill-modal";

const STATUS_ORDER: SkillStatus[] = [
  "en_exploration",
  "favori",
  "en_pause_archive",
  "maitrise",
];

function IconButton({
  label,
  onClick,
  children,
  danger = false,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        "grid size-7 place-items-center rounded-sm text-muted/80 transition-colors hover:bg-surface-2",
        danger ? "hover:text-brick" : "hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

export function SkillCard({
  skill,
  mode,
  onEdit,
}: {
  skill: Skill;
  mode: "radar" | "projet";
  onEdit: (skill: Skill) => void;
}) {
  const router = useRouter();
  const hasSteps = skill.steps.length > 0;

  const [localDone, setLocalDone] = useState<Record<string, boolean>>({});
  const [stepDraft, setStepDraft] = useState("");
  const [addingStep, setAddingStep] = useState(false);
  const [addKind, setAddKind] = useState<"achievement" | "blocker" | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [addingNote, setAddingNote] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setLocalDone({});
    setConfirmDelete(false);
    setError(null);
  }, [skill]);

  // Question d'intérêt : après au moins une session sur une exploration en cours
  const interestKey = `elan:interest:${skill.id}:${skill.sessionCount}`;
  const interestCandidate =
    mode === "radar" &&
    skill.category === "exploration" &&
    skill.status === "en_exploration" &&
    skill.sessionCount >= 1;

  useEffect(() => {
    if (!interestCandidate) return;
    try {
      setDismissed(window.localStorage.getItem(interestKey) === "1");
    } catch {
      setDismissed(false);
    }
  }, [interestCandidate, interestKey]);

  const showInterest = interestCandidate && !dismissed;

  const doneCount = skill.steps.filter(
    (step) => localDone[step.id] ?? step.done,
  ).length;
  const progress = hasSteps
    ? Math.round((doneCount / skill.steps.length) * 100)
    : skill.progress;

  const toggleStep = async (step: SkillStep) => {
    const current = localDone[step.id] ?? step.done;
    const next = !current;
    setError(null);
    setLocalDone((previous) => ({ ...previous, [step.id]: next }));
    const result = await runAction(() =>
      toggleSkillStepAction({ id: step.id, done: next }),
    );
    if (!result.ok) {
      setLocalDone((previous) => {
        const copy = { ...previous };
        delete copy[step.id];
        return copy;
      });
      setError(result.error);
      return;
    }
    router.refresh();
  };

  const removeStep = async (step: SkillStep) => {
    setError(null);
    const result = await runAction(() => deleteSkillStepAction(step.id));
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  };

  const handleAddStep = async (event: FormEvent) => {
    event.preventDefault();
    const label = stepDraft.trim();
    if (!label || addingStep) return;
    setAddingStep(true);
    setError(null);
    const result = await runAction(() =>
      addSkillStepAction({ skillId: skill.id, label }),
    );
    setAddingStep(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setStepDraft("");
    router.refresh();
  };

  const handleAddNote = async (event: FormEvent) => {
    event.preventDefault();
    const label = noteDraft.trim();
    if (!label || addingNote || !addKind) return;
    setAddingNote(true);
    setError(null);
    const result = await runAction(() =>
      updateSkillAction(
        addKind === "achievement"
          ? { id: skill.id, addAchievement: label }
          : { id: skill.id, addBlocker: label },
      ),
    );
    setAddingNote(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setNoteDraft("");
    setAddKind(null);
    router.refresh();
  };

  const removeAchievement = async (value: string) => {
    setError(null);
    const result = await runAction(() =>
      updateSkillAction({
        id: skill.id,
        achievements: skill.achievements.filter((item) => item !== value),
      }),
    );
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  };

  const removeBlocker = async (value: string) => {
    setError(null);
    const result = await runAction(() =>
      updateSkillAction({ id: skill.id, removeBlocker: value }),
    );
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  };

  const changeStatus = async (next: SkillStatus) => {
    if (next === skill.status || statusBusy) return;
    setStatusBusy(true);
    setError(null);
    // Devenir « Favori » depuis le radar fait entrer le sujet dans le plan de carrière.
    const promote =
      next === "favori" && skill.category === "exploration";
    const result = await runAction(() =>
      updateSkillAction({
        id: skill.id,
        status: next,
        ...(promote ? { category: "projet" as const } : {}),
      }),
    );
    setStatusBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  };

  const dismissInterest = () => {
    try {
      window.localStorage.setItem(interestKey, "1");
    } catch {
      // stockage local indisponible : on masque simplement pour cette vue
    }
    setDismissed(true);
  };

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    setError(null);
    const result = await runAction(() => deleteSkillAction(skill.id));
    setDeleting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  };

  return (
    <article className="flex flex-col rounded-md border border-line bg-surface p-4 shadow-[var(--shadow-soft)] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <StatusChip status={skill.status} />
          <span className="font-mono text-[10.5px] text-muted">
            {skill.sessionCount} session{skill.sessionCount > 1 ? "s" : ""}
          </span>
        </div>
        <div className="-mr-1.5 -mt-1 flex shrink-0 items-center gap-0.5">
          <IconButton label={`Modifier ${skill.name}`} onClick={() => onEdit(skill)}>
            <Pencil size={13.5} />
          </IconButton>
          <IconButton
            label={`Supprimer ${skill.name}`}
            danger
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 size={13.5} />
          </IconButton>
        </div>
      </div>

      <h3 className="mt-3 font-display text-[21px] leading-[1.12] tracking-[-0.025em] text-ink">
        {skill.name}
      </h3>
      {skill.description ? (
        <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">
          {skill.description}
        </p>
      ) : null}

      {skill.contextNote ? (
        <p className="mt-3 flex items-start gap-2 rounded-sm border border-line bg-canvas/55 px-2.5 py-2 text-[12px] leading-relaxed text-ink-2">
          <StickyNote size={13} className="mt-0.5 shrink-0 text-muted" />
          <span>{skill.contextNote}</span>
        </p>
      ) : null}

      <div className="mt-4">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            Progression
          </span>
          <span className="font-display text-[20px] font-semibold leading-none tabular text-ink">
            {progress}
            <span className="ml-0.5 text-[12px] font-medium text-muted">%</span>
          </span>
        </div>
        <Progress
          value={progress}
          tone={statusTone[skill.status]}
          className="mt-2"
          label={`Progression de ${skill.name}`}
        />
        {hasSteps ? (
          <p className="mt-1.5 text-[11.5px] text-muted">
            Calculée sur {doneCount}/{skill.steps.length} micro-étape
            {skill.steps.length > 1 ? "s" : ""} cochée
            {doneCount > 1 ? "s" : ""}.
          </p>
        ) : null}
      </div>

      {showInterest ? (
        <div className="mt-4 rounded-md border border-cobalt/20 bg-cobalt-soft/55 px-3 py-3">
          <p className="text-[13px] font-medium leading-snug text-ink">
            Toujours envie d&apos;explorer « {skill.name} »&nbsp;?
          </p>
          <p className="mt-1 text-[12px] leading-relaxed text-ink-2">
            Ça fait {skill.sessionCount} session
            {skill.sessionCount > 1 ? "s" : ""} : tu peux en faire un favori pour
            l&apos;intégrer à tes projets, ou le mettre de côté sans regret.
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="primary"
              disabled={statusBusy}
              onClick={() => changeStatus("favori")}
            >
              Oui, favori
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={statusBusy}
              onClick={() => changeStatus("en_pause_archive")}
            >
              Mettre en pause
            </Button>
            <button
              type="button"
              onClick={dismissInterest}
              className="px-1 text-[12px] text-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink"
            >
              Pas maintenant
            </button>
          </div>
        </div>
      ) : null}

      <div className="mt-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            Micro-étapes
            {hasSteps ? ` · ${doneCount}/${skill.steps.length}` : ""}
          </span>
        </div>

        {hasSteps ? (
          <ul className="mt-2 space-y-1.5">
            {skill.steps.map((step) => {
              const done = localDone[step.id] ?? step.done;
              return (
                <li key={step.id} className="group flex items-start gap-2">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={done}
                    aria-label={`${done ? "Décocher" : "Cocher"} ${step.label}`}
                    onClick={() => toggleStep(step)}
                    className={cn(
                      "mt-px grid size-[18px] shrink-0 place-items-center rounded-[5px] border transition-colors",
                      done
                        ? "border-green bg-green text-white"
                        : "border-line-strong bg-surface text-transparent hover:border-ink",
                    )}
                  >
                    <Check size={12} strokeWidth={3} />
                  </button>
                  <span
                    className={cn(
                      "min-w-0 flex-1 text-[13px] leading-snug",
                      done
                        ? "text-muted line-through decoration-line-strong"
                        : "text-ink-2",
                    )}
                  >
                    {step.label}
                  </span>
                  <button
                    type="button"
                    aria-label={`Supprimer la micro-étape ${step.label}`}
                    onClick={() => removeStep(step)}
                    className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-[4px] text-muted/45 transition-colors hover:bg-surface-2 hover:text-brick"
                  >
                    <X size={13} />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}

        <form onSubmit={handleAddStep} className="mt-2 flex gap-1.5">
          <input
            value={stepDraft}
            onChange={(event) => setStepDraft(event.target.value)}
            placeholder={
              hasSteps
                ? "Ajouter une micro-étape…"
                : "Découper en petites étapes (ex. Regarder le chapitre 2)…"
            }
            aria-label={`Ajouter une micro-étape pour ${skill.name}`}
            maxLength={300}
            className="h-8 min-w-0 flex-1 rounded-sm border border-line bg-canvas/50 px-2.5 text-[12.5px] text-ink outline-none transition-colors placeholder:text-muted/75 focus:border-cobalt"
          />
          <button
            type="submit"
            disabled={!stepDraft.trim() || addingStep}
            aria-label="Ajouter la micro-étape"
            className="grid size-8 shrink-0 place-items-center rounded-sm border border-line bg-surface text-ink-2 transition-colors hover:border-line-strong hover:bg-surface-2 hover:text-ink disabled:opacity-40"
          >
            <Plus size={15} />
          </button>
        </form>
      </div>

      <div className="mt-4 grid gap-3.5 border-t border-line pt-3.5 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              <Sparkles size={12} className="text-green" />
              Réalisations
            </span>
            <button
              type="button"
              aria-label="Ajouter une réalisation"
              onClick={() => {
                setAddKind(addKind === "achievement" ? null : "achievement");
                setNoteDraft("");
              }}
              className="grid size-6 place-items-center rounded-[5px] text-muted transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <Plus size={14} />
            </button>
          </div>
          {skill.achievements.length > 0 ? (
            <ul className="mt-1.5 space-y-1">
              {skill.achievements.map((item) => (
                <li key={item} className="group flex items-start gap-1.5 text-[12.5px] leading-snug text-ink-2">
                  <Check size={12} strokeWidth={2.6} className="mt-1 shrink-0 text-green" />
                  <span className="min-w-0 flex-1">{item}</span>
                  <button
                    type="button"
                    aria-label={`Retirer la réalisation ${item}`}
                    onClick={() => removeAchievement(item)}
                    className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-[4px] text-muted/45 transition-colors hover:bg-surface-2 hover:text-brick"
                  >
                    <X size={12} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-[12px] leading-snug text-muted">
              Rien de noté — même une petite victoire compte.
            </p>
          )}
          {addKind === "achievement" ? (
            <form onSubmit={handleAddNote} className="mt-2 flex gap-1.5">
              <input
                autoFocus
                value={noteDraft}
                onChange={(event) => setNoteDraft(event.target.value)}
                placeholder="Ex. Premier script lancé"
                maxLength={400}
                className="h-8 min-w-0 flex-1 rounded-sm border border-line bg-surface px-2 text-[12px] text-ink outline-none focus:border-cobalt"
              />
              <button
                type="submit"
                disabled={!noteDraft.trim() || addingNote}
                className="h-8 shrink-0 rounded-sm bg-ink px-2.5 text-[12px] font-medium text-[#f4f6f0] transition-colors hover:bg-[#2c3a37] disabled:opacity-40"
              >
                OK
              </button>
            </form>
          ) : null}
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              <TriangleAlert size={12} className="text-amber" />
              Blocages
            </span>
            <button
              type="button"
              aria-label="Ajouter un blocage"
              onClick={() => {
                setAddKind(addKind === "blocker" ? null : "blocker");
                setNoteDraft("");
              }}
              className="grid size-6 place-items-center rounded-[5px] text-muted transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <Plus size={14} />
            </button>
          </div>
          {skill.blockers.length > 0 ? (
            <ul className="mt-1.5 space-y-1">
              {skill.blockers.map((item) => (
                <li key={item} className="group flex items-start gap-1.5 text-[12.5px] leading-snug text-ink-2">
                  <span className="mt-[6px] size-1.5 shrink-0 rounded-full bg-amber" aria-hidden />
                  <span className="min-w-0 flex-1">{item}</span>
                  <button
                    type="button"
                    aria-label={`Retirer le blocage ${item}`}
                    onClick={() => removeBlocker(item)}
                    className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-[4px] text-muted/45 transition-colors hover:bg-surface-2 hover:text-brick"
                  >
                    <X size={12} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-[12px] leading-snug text-muted">
              Aucun blocage identifié.
            </p>
          )}
          {addKind === "blocker" ? (
            <form onSubmit={handleAddNote} className="mt-2 flex gap-1.5">
              <input
                autoFocus
                value={noteDraft}
                onChange={(event) => setNoteDraft(event.target.value)}
                placeholder="Ex. Les boucles et les erreurs"
                maxLength={400}
                className="h-8 min-w-0 flex-1 rounded-sm border border-line bg-surface px-2 text-[12px] text-ink outline-none focus:border-cobalt"
              />
              <button
                type="submit"
                disabled={!noteDraft.trim() || addingNote}
                className="h-8 shrink-0 rounded-sm bg-ink px-2.5 text-[12px] font-medium text-[#f4f6f0] transition-colors hover:bg-[#2c3a37] disabled:opacity-40"
              >
                OK
              </button>
            </form>
          ) : null}
        </div>
      </div>

      {error ? (
        <p role="alert" className="mt-3 rounded-sm bg-brick-soft/70 px-2.5 py-1.5 text-[11.5px] text-brick">
          {error}
        </p>
      ) : null}

      {confirmDelete ? (
        <div className="mt-4 rounded-sm border border-brick/25 bg-brick-soft/60 px-3 py-2.5">
          <p className="text-[12.5px] text-ink">
            Supprimer « {skill.name} » et tout son suivi&nbsp;?
          </p>
          <div className="mt-2 flex gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setConfirmDelete(false)}
              disabled={deleting}
            >
              Non, garder
            </Button>
            <Button size="sm" variant="danger" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Suppression…" : "Oui, supprimer"}
            </Button>
          </div>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3.5">
        <label className="flex items-center gap-2 text-[11.5px] text-muted">
          Statut
          <span className="relative inline-flex items-center">
            <select
              value={skill.status}
              disabled={statusBusy}
              onChange={(event) => changeStatus(event.target.value as SkillStatus)}
              aria-label={`Statut de ${skill.name}`}
              className="h-8 appearance-none rounded-sm border border-line bg-canvas/50 pl-2.5 pr-7 text-[12.5px] font-medium text-ink outline-none transition-colors focus:border-cobalt disabled:opacity-50"
            >
              {STATUS_ORDER.map((option) => (
                <option key={option} value={option}>
                  {STATUS_LABELS[option]}
                </option>
              ))}
            </select>
            <ChevronDown
              size={13}
              className="pointer-events-none absolute right-2 text-muted"
            />
          </span>
        </label>

        {mode === "radar" &&
        skill.category === "exploration" &&
        skill.status !== "en_pause_archive" &&
        skill.status !== "maitrise" ? (
          <button
            type="button"
            onClick={() => changeStatus("favori")}
            disabled={statusBusy}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-green underline-offset-4 hover:underline disabled:opacity-50"
          >
            <Lightbulb size={13} />
            En faire un favori
          </button>
        ) : null}

        {mode === "projet" && skill.status === "maitrise" ? (
          <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-violet">
            Projet abouti
          </span>
        ) : null}
      </div>
    </article>
  );
}

export type { SkillModalState };
