"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputClass, Label, textareaClass } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Progress } from "@/components/ui/progress";
import { createDeadlineAction, deleteDeadlineAction, updateDeadlineAction } from "@/lib/actions";
import { runAction } from "@/lib/client-action";
import { addDaysToDateKey } from "@/lib/time";
import type { Deadline } from "@/lib/types";

export type DeadlineModalState =
  | { mode: "create" }
  | { mode: "edit"; deadline: Deadline };

export function DeadlineModal({
  state,
  todayKey,
  onClose,
}: {
  state: DeadlineModalState;
  todayKey: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const editing = state.mode === "edit" ? state.deadline : null;
  const hasSubtasks = (editing?.subtasks.length ?? 0) > 0;

  const [title, setTitle] = useState(editing?.title ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [dueDate, setDueDate] = useState(
    editing?.dueDate ?? `${addDaysToDateKey(todayKey, 3)}T18:00`,
  );
  const [progress, setProgress] = useState(editing?.progress ?? 0);
  const [subtasksText, setSubtasksText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const subtasks = subtasksText
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  const manualProgress = hasSubtasks || subtasks.length > 0;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("Donne un titre à l'échéance.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(dueDate)) {
      setError("Choisis une date butoir complète (date et heure).");
      return;
    }

    setPending(true);
    setError(null);

    if (editing) {
      const result = await runAction(() =>
        updateDeadlineAction({
          id: editing.id,
          title: cleanTitle,
          description: description.trim() ? description.trim() : null,
          dueDate,
          ...(editing.subtasks.length === 0 ? { progress } : {}),
        }),
      );
      setPending(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
    } else {
      const result = await runAction(() =>
        createDeadlineAction({
          title: cleanTitle,
          description: description.trim() ? description.trim() : null,
          dueDate,
          subtasks,
          ...(subtasks.length === 0 ? { progress } : {}),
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
    const result = await runAction(() => deleteDeadlineAction(editing.id));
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
      title={editing ? "Modifier l'échéance" : "Nouvelle échéance"}
      description="Une date butoir souple : elle te donne un cap, pas un couvre-feu."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Titre" htmlFor="deadline-title">
          <input
            id="deadline-title"
            className={inputClass}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Ex. Préparer le support de cours"
            maxLength={160}
            autoFocus
          />
        </Field>

        <Field label="Description" hint="optionnel" htmlFor="deadline-description">
          <textarea
            id="deadline-description"
            className={textareaClass}
            rows={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Le résultat attendu, en une ou deux phrases."
            maxLength={2000}
          />
        </Field>

        <Field label="Date butoir" htmlFor="deadline-due">
          <input
            id="deadline-due"
            type="datetime-local"
            className={inputClass}
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
          />
        </Field>

        {manualProgress ? (
          <div className="rounded-sm border border-line bg-canvas/50 px-3 py-2.5 text-[12.5px] leading-relaxed text-ink-2">
            L&apos;avancement se calcule tout seul à partir des sous-tâches
            cochées.
          </div>
        ) : (
          <div>
            <Label hint={`${progress} %`}>Avancement</Label>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={progress}
              onChange={(event) => setProgress(Number(event.target.value))}
              className="h-2 w-full cursor-pointer accent-[var(--ink)]"
              aria-label="Avancement de l'échéance"
            />
            <Progress value={progress} className="mt-2" tone="ink" label="Avancement" />
          </div>
        )}

        {!editing ? (
          <Field
            label="Sous-tâches"
            hint="une par ligne · optionnel"
            htmlFor="deadline-subtasks"
          >
            <textarea
              id="deadline-subtasks"
              className={textareaClass}
              rows={3}
              value={subtasksText}
              onChange={(event) => setSubtasksText(event.target.value)}
              placeholder={"Rédiger le plan\nPréparer les exercices\nRelire les diapositives"}
            />
          </Field>
        ) : editing.subtasks.length > 0 ? (
          <p className="text-[12px] text-muted">
            {editing.subtasks.length} sous-tâche
            {editing.subtasks.length > 1 ? "s" : ""} — ajoute, coche ou supprime
            depuis la carte de l&apos;échéance.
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
              Supprimer « {editing.title} » et ses sous-tâches ?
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
                    : "Créer l'échéance"}
              </Button>
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
}
