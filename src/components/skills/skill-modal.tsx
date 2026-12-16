"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { statusPalette, statusTone } from "@/components/ui/chip";
import { Field, inputClass, Label, textareaClass } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Progress } from "@/components/ui/progress";
import {
  createSkillAction,
  deleteSkillAction,
  updateSkillAction,
} from "@/lib/actions";
import { runAction } from "@/lib/client-action";
import {
  CATEGORY_LABELS,
  STATUS_LABELS,
  type Skill,
  type SkillCategory,
  type SkillStatus,
} from "@/lib/types";
import { cn } from "@/lib/utils";

export type SkillModalState =
  | { mode: "create" }
  | { mode: "edit"; skill: Skill };

const STATUS_ORDER: SkillStatus[] = [
  "en_exploration",
  "favori",
  "en_pause_archive",
  "maitrise",
];

function splitLines(value: string) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function SkillModal({
  state,
  mode,
  onClose,
}: {
  state: SkillModalState;
  mode: "radar" | "projet";
  onClose: () => void;
}) {
  const router = useRouter();
  const editing = state.mode === "edit" ? state.skill : null;
  const hasSteps = (editing?.steps.length ?? 0) > 0;

  const [name, setName] = useState(editing?.name ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [category, setCategory] = useState<SkillCategory>(
    editing?.category ?? (mode === "projet" ? "projet" : "exploration"),
  );
  const [status, setStatus] = useState<SkillStatus>(
    editing?.status ?? (mode === "projet" ? "favori" : "en_exploration"),
  );
  const [progress, setProgress] = useState(editing?.progress ?? 0);
  const [contextNote, setContextNote] = useState(editing?.contextNote ?? "");
  const [achievementsText, setAchievementsText] = useState(
    editing?.achievements.join("\n") ?? "",
  );
  const [blockersText, setBlockersText] = useState(
    editing?.blockers.join("\n") ?? "",
  );
  const [stepsText, setStepsText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const lockedProgress = hasSteps || status === "maitrise";
  const displayedProgress = status === "maitrise" ? 100 : progress;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const cleanName = name.trim();
    if (!cleanName) {
      setError("Donne un nom à la compétence ou au projet.");
      return;
    }

    setPending(true);
    setError(null);
    const achievements = splitLines(achievementsText);
    const blockers = splitLines(blockersText);
    const finalProgress = status === "maitrise" ? 100 : progress;

    if (editing) {
      const result = await runAction(() =>
        updateSkillAction({
          id: editing.id,
          name: cleanName,
          description: description.trim() ? description.trim() : null,
          category,
          status,
          contextNote: contextNote.trim() ? contextNote.trim() : null,
          achievements,
          blockers,
          ...(hasSteps ? {} : { progress: finalProgress }),
        }),
      );
      setPending(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
    } else {
      const result = await runAction(() =>
        createSkillAction({
          name: cleanName,
          description: description.trim() ? description.trim() : null,
          category,
          status,
          progress: finalProgress,
          contextNote: contextNote.trim() ? contextNote.trim() : null,
          achievements,
          blockers,
          steps: splitLines(stepsText),
        }),
      );
      setPending(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
    }
    onClose();
    router.refresh();
  };

  const handleDelete = async () => {
    if (!editing || pending) return;
    setPending(true);
    setError(null);
    const result = await runAction(() => deleteSkillAction(editing.id));
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onClose();
    router.refresh();
  };

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title={
        editing
          ? "Modifier la fiche"
          : mode === "projet"
            ? "Nouveau projet"
            : "Nouvelle exploration"
      }
      description={
        mode === "projet"
          ? "Un projet concret à faire avancer par petites étapes, sans date butoir imposée."
          : "Un sujet qui t'attire : note où tu en es, ce que tu as réussi et ce qui te bloque."
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nom" htmlFor="skill-name" className="sm:col-span-2">
            <input
              id="skill-name"
              className={inputClass}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={
                mode === "projet"
                  ? "Ex. Automatiser mon budget avec Python"
                  : "Ex. Automatisation n8n, Design d'interfaces…"
              }
              maxLength={160}
              autoFocus
            />
          </Field>

          <Field
            label="Description"
            hint="optionnel"
            htmlFor="skill-description"
            className="sm:col-span-2"
          >
            <textarea
              id="skill-description"
              className={textareaClass}
              rows={2}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="En une phrase : de quoi parle ce sujet, ou ce que tu veux en faire."
              maxLength={2000}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Espace</Label>
            <div className="grid grid-cols-2 gap-1 rounded-sm border border-line bg-canvas/60 p-1">
              {(["exploration", "projet"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setCategory(option)}
                  className={cn(
                    "h-8 rounded-[5px] px-2 text-[12.5px] font-medium transition-colors",
                    category === option
                      ? "bg-ink text-[#f4f6f0]"
                      : "text-ink-2 hover:text-ink",
                  )}
                >
                  {CATEGORY_LABELS[option]}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[11.5px] leading-snug text-muted">
              {category === "exploration"
                ? "Rangé dans le radar, avec la question d'intérêt après une session."
                : "Rangé dans les projets, avec un vrai suivi de backlog."}
            </p>
          </div>

          <div>
            <Label>Statut</Label>
            <div className="grid grid-cols-2 gap-1.5">
              {STATUS_ORDER.map((option) => {
                const palette = statusPalette[option];
                const active = status === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatus(option)}
                    className={cn(
                      "flex h-8 items-center gap-1.5 rounded-sm border px-2 text-[12px] font-medium transition-colors",
                      active
                        ? "border-ink/30 bg-surface-2 text-ink"
                        : "border-line bg-surface text-ink-2 hover:border-line-strong",
                    )}
                  >
                    <span className={cn("size-1.5 rounded-full", palette.dot)} />
                    {STATUS_LABELS[option]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <Field
          label="Note de contexte"
          hint="source, format, temps passé"
          htmlFor="skill-context"
        >
          <input
            id="skill-context"
            className={inputClass}
            value={contextNote}
            onChange={(event) => setContextNote(event.target.value)}
            placeholder="Ex. Vidéo YouTube de 3 h · 2 h 15 visionnées"
            maxLength={500}
          />
        </Field>

        {lockedProgress ? (
          <div className="rounded-sm border border-line bg-canvas/50 px-3 py-2.5">
            <div className="flex items-center justify-between text-[12.5px] text-ink-2">
              <span>
                {status === "maitrise"
                  ? "Statut « Maîtrisé » : progression fixée à 100 %."
                  : "Progression calculée à partir des micro-étapes."}
              </span>
              <span className="font-mono text-[12px] font-medium text-ink">
                {status === "maitrise"
                  ? "100 %"
                  : hasSteps
                    ? `${editing?.progress ?? 0} %`
                    : ""}
              </span>
            </div>
            <Progress
              value={status === "maitrise" ? 100 : editing?.progress ?? 0}
              tone={statusTone[status]}
              className="mt-2"
              size="sm"
            />
          </div>
        ) : (
          <div>
            <Label hint={`${progress} %`}>Où tu en es</Label>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={progress}
              onChange={(event) => setProgress(Number(event.target.value))}
              className="h-2 w-full cursor-pointer accent-[var(--ink)]"
              aria-label="Progression"
            />
            <Progress value={progress} tone="ink" className="mt-2" size="sm" />
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Réalisations concrètes"
            hint="une par ligne"
            htmlFor="skill-achievements"
          >
            <textarea
              id="skill-achievements"
              className={textareaClass}
              rows={3}
              value={achievementsText}
              onChange={(event) => setAchievementsText(event.target.value)}
              placeholder={"Premier workflow webhook fonctionnel\nScript de sauvegarde lancé"}
            />
          </Field>
          <Field
            label="Blocages / points à revoir"
            hint="une par ligne"
            htmlFor="skill-blockers"
          >
            <textarea
              id="skill-blockers"
              className={textareaClass}
              rows={3}
              value={blockersText}
              onChange={(event) => setBlockersText(event.target.value)}
              placeholder={"Gestion des erreurs dans les boucles\nLes décorateurs"}
            />
          </Field>
        </div>

        {!editing ? (
          <Field
            label="Premières micro-étapes"
            hint="une par ligne · optionnel"
            htmlFor="skill-steps"
          >
            <textarea
              id="skill-steps"
              className={textareaClass}
              rows={3}
              value={stepsText}
              onChange={(event) => setStepsText(event.target.value)}
              placeholder={"Installer l'environnement\nSuivre le chapitre 1\nFaire un mini-exercice"}
            />
          </Field>
        ) : hasSteps ? (
          <p className="text-[12px] text-muted">
            {editing?.steps.length} micro-étape
            {editing && editing.steps.length > 1 ? "s" : ""} — ajoute, coche ou
            supprime depuis la carte.
          </p>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="rounded-sm border border-brick/20 bg-brick-soft/70 px-3 py-2 text-[12.5px] text-ink"
          >
            {error}
          </p>
        ) : null}

        {confirmDelete && editing ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-brick/25 bg-brick-soft/60 px-3 py-2.5">
            <span className="text-[13px] text-ink">
              Supprimer « {editing.name} » et ses micro-étapes ?
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setConfirmDelete(false)}
                disabled={pending}
              >
                Non, garder
              </Button>
              <Button size="sm" variant="danger" onClick={handleDelete} disabled={pending}>
                {pending ? "Suppression…" : "Oui, supprimer"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
            {editing ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-brick underline-offset-4 hover:underline"
              >
                <Trash2 size={14} />
                Supprimer
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button variant="ghost" onClick={onClose} disabled={pending}>
                Annuler
              </Button>
              <Button type="submit" variant="primary" disabled={pending}>
                {pending
                  ? "Enregistrement…"
                  : editing
                    ? "Enregistrer"
                    : "Créer la fiche"}
              </Button>
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
}
