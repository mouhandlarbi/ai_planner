"use client";

import {
  Check,
  Flag,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { DueChip } from "@/components/ui/chip";
import { Progress } from "@/components/ui/progress";
import {
  addSubtaskAction,
  deleteDeadlineAction,
  deleteSubtaskAction,
  toggleSubtaskAction,
  updateDeadlineAction,
} from "@/lib/actions";
import { runAction } from "@/lib/client-action";
import { dueInfo, formatDueDateTime, formatShortDateFr } from "@/lib/time";
import type { Deadline, Subtask } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DeadlineModal, type DeadlineModalState } from "./deadline-modal";

function IconButton({
  label,
  onClick,
  children,
  danger = false,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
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

function DeadlineCard({
  deadline,
  todayKey,
  onEdit,
}: {
  deadline: Deadline;
  todayKey: string;
  onEdit: (deadline: Deadline) => void;
}) {
  const router = useRouter();
  const due = dueInfo(deadline.dueDate, todayKey);
  const [localDone, setLocalDone] = useState<Record<string, boolean>>({});
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [marking, setMarking] = useState(false);

  useEffect(() => {
    setLocalDone({});
    setConfirmDelete(false);
  }, [deadline]);

  const hasSubtasks = deadline.subtasks.length > 0;
  const doneCount = deadline.subtasks.filter(
    (subtask) => localDone[subtask.id] ?? subtask.done,
  ).length;
  const progress = hasSubtasks
    ? Math.round((doneCount / deadline.subtasks.length) * 100)
    : deadline.progress;

  const toggleSubtask = async (subtask: Subtask) => {
    const current = localDone[subtask.id] ?? subtask.done;
    const next = !current;
    setError(null);
    setLocalDone((previous) => ({ ...previous, [subtask.id]: next }));
    const result = await runAction(() =>
      toggleSubtaskAction({ id: subtask.id, done: next }),
    );
    if (!result.ok) {
      setLocalDone((previous) => {
        const copy = { ...previous };
        delete copy[subtask.id];
        return copy;
      });
      setError(result.error);
      return;
    }
    router.refresh();
  };

  const removeSubtask = async (subtask: Subtask) => {
    setError(null);
    const result = await runAction(() => deleteSubtaskAction(subtask.id));
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  };

  const handleAddSubtask = async (event: FormEvent) => {
    event.preventDefault();
    const label = draft.trim();
    if (!label || adding) return;
    setAdding(true);
    setError(null);
    const result = await runAction(() =>
      addSubtaskAction({ deadlineId: deadline.id, label }),
    );
    setAdding(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setDraft("");
    router.refresh();
  };

  const markDone = async () => {
    if (marking) return;
    setMarking(true);
    setError(null);
    const result = await runAction(() =>
      updateDeadlineAction({ id: deadline.id, status: "done" }),
    );
    setMarking(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  };

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    setError(null);
    const result = await runAction(() => deleteDeadlineAction(deadline.id));
    setDeleting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  };

  return (
    <article className="rounded-md border border-line bg-canvas/45 px-3.5 py-3 transition-colors hover:border-line-strong">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <DueChip label={due.label} tone={due.tone} />
          <span className="font-mono text-[10.5px] text-muted">
            {formatDueDateTime(deadline.dueDate)}
          </span>
        </div>
        <div className="-mr-1.5 -mt-1 flex shrink-0 items-center gap-0.5">
          <IconButton label="Modifier l'échéance" onClick={() => onEdit(deadline)}>
            <Pencil size={13.5} />
          </IconButton>
          <IconButton label="Marquer comme terminée" onClick={markDone}>
            <Check size={15} />
          </IconButton>
          <IconButton
            label="Supprimer l'échéance"
            danger
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 size={13.5} />
          </IconButton>
        </div>
      </div>

      <h3 className="mt-1.5 text-[14.5px] font-semibold leading-snug tracking-[-0.01em] text-ink">
        {deadline.title}
      </h3>
      {deadline.description ? (
        <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2/85">
          {deadline.description}
        </p>
      ) : null}

      {confirmDelete ? (
        <div className="mt-3 rounded-sm border border-brick/25 bg-brick-soft/60 px-3 py-2">
          <p className="text-[12.5px] text-ink">
            Supprimer cette échéance{hasSubtasks ? " et ses sous-tâches" : ""} ?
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

      <div className="mt-3 flex items-center gap-2.5">
        <Progress
          value={progress}
          tone={due.tone === "today" ? "signal" : hasSubtasks ? "ink" : "ink"}
          size="sm"
          className="flex-1"
          label={`Avancement de ${deadline.title}`}
        />
        <span className="w-9 text-right font-mono text-[11px] tabular text-ink-2">
          {progress} %
        </span>
      </div>

      {hasSubtasks ? (
        <ul className="mt-3 space-y-1.5">
          {deadline.subtasks.map((subtask) => {
            const done = localDone[subtask.id] ?? subtask.done;
            return (
              <li key={subtask.id} className="group flex items-start gap-2">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={done}
                  aria-label={`${done ? "Décocher" : "Cocher"} ${subtask.label}`}
                  onClick={() => toggleSubtask(subtask)}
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
                  {subtask.label}
                </span>
                <button
                  type="button"
                  aria-label={`Supprimer la sous-tâche ${subtask.label}`}
                  onClick={() => removeSubtask(subtask)}
                  className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-[4px] text-muted/45 transition-colors hover:bg-surface-2 hover:text-brick"
                >
                  <X size={13} />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      <form onSubmit={handleAddSubtask} className="mt-2.5 flex gap-1.5">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Ajouter une sous-tâche…"
          aria-label={`Nouvelle sous-tâche pour ${deadline.title}`}
          maxLength={300}
          className="h-8 min-w-0 flex-1 rounded-sm border border-line bg-surface px-2.5 text-[12.5px] text-ink outline-none transition-colors placeholder:text-muted/75 focus:border-cobalt"
        />
        <button
          type="submit"
          disabled={!draft.trim() || adding}
          aria-label="Ajouter la sous-tâche"
          className="grid size-8 shrink-0 place-items-center rounded-sm border border-line bg-surface text-ink-2 transition-colors hover:border-line-strong hover:bg-surface-2 hover:text-ink disabled:opacity-40"
        >
          <Plus size={15} />
        </button>
      </form>

      {error ? (
        <p role="alert" className="mt-2 text-[11.5px] text-brick">
          {error}
        </p>
      ) : null}
    </article>
  );
}

export function DeadlinesPanel({
  deadlines,
  todayKey,
}: {
  deadlines: Deadline[];
  todayKey: string;
}) {
  const router = useRouter();
  const [modal, setModal] = useState<DeadlineModalState | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [reopening, setReopening] = useState<string | null>(null);

  const active = deadlines
    .filter((deadline) => deadline.status === "active")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const done = deadlines
    .filter((deadline) => deadline.status === "done")
    .sort((a, b) => b.dueDate.localeCompare(a.dueDate));

  const reopen = async (deadline: Deadline) => {
    setReopening(deadline.id);
    await runAction(() =>
      updateDeadlineAction({
        id: deadline.id,
        status: "active",
        ...(deadline.subtasks.length === 0 ? { progress: 0 } : {}),
      }),
    );
    setReopening(null);
    router.refresh();
  };

  return (
    <section className="flex flex-col overflow-hidden rounded-md border border-line bg-surface shadow-[var(--shadow-soft)] xl:sticky xl:top-8 xl:max-h-[calc(100dvh-4rem)]">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5 xl:px-4">
        <div>
          <div className="flex items-center gap-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted">
            <Flag size={13} />
            Échéances
            {active.length > 0 ? (
              <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-ink px-1 font-mono text-[10px] font-semibold leading-none text-[#f4f6f0]">
                {active.length}
              </span>
            ) : null}
          </div>
          <h2 className="mt-1 font-display text-[21px] leading-tight tracking-[-0.025em]">
            Dates butoir
          </h2>
        </div>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setModal({ mode: "create" })}
          className="border-line-strong"
        >
          <Plus size={15} />
          Ajouter
        </Button>
      </header>

      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-3 sm:px-4">
        {active.length === 0 ? (
          <div className="rounded-md border border-dashed border-line-strong px-4 py-6 text-center">
            <p className="text-[13px] font-medium text-ink">
              Aucune échéance active.
            </p>
            <p className="mx-auto mt-1 max-w-[28ch] text-[12px] leading-relaxed text-muted">
              Ajoute une date butoir pour donner un cap à une intention — sans
              créneau imposé.
            </p>
            <Button
              size="sm"
              variant="ghost"
              className="mt-3"
              onClick={() => setModal({ mode: "create" })}
            >
              <Plus size={15} />
              Nouvelle échéance
            </Button>
          </div>
        ) : (
          active.map((deadline) => (
            <DeadlineCard
              key={deadline.id}
              deadline={deadline}
              todayKey={todayKey}
              onEdit={(item) => setModal({ mode: "edit", deadline: item })}
            />
          ))
        )}

        {done.length > 0 ? (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowDone((value) => !value)}
              aria-expanded={showDone}
              className="flex w-full items-center justify-between rounded-sm px-1 py-1.5 text-[12px] font-medium text-muted transition-colors hover:text-ink"
            >
              <span>
                Terminées ({done.length})
              </span>
              <span className="font-mono text-[10.5px] uppercase tracking-[0.1em]">
                {showDone ? "Masquer" : "Afficher"}
              </span>
            </button>
            {showDone ? (
              <div className="mt-1.5 space-y-1.5">
                {done.map((deadline) => (
                  <article
                    key={deadline.id}
                    className="flex items-center gap-2.5 rounded-md border border-line bg-canvas/30 px-3 py-2.5"
                  >
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-green-soft text-green">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-ink-2">
                        {deadline.title}
                      </p>
                      <p className="font-mono text-[10px] text-muted">
                        Échéance du {formatShortDateFr(deadline.dueDate.slice(0, 10))}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => reopen(deadline)}
                      disabled={reopening === deadline.id}
                      title="Rouvrir l'échéance"
                      aria-label={`Rouvrir ${deadline.title}`}
                      className="grid size-7 shrink-0 place-items-center rounded-sm text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-50"
                    >
                      <RotateCcw size={13.5} />
                    </button>
                  </article>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <footer className="shrink-0 border-t border-line px-4 py-2.5 text-[11.5px] leading-relaxed text-muted xl:px-4">
        Une échéance dépassée n&apos;est jamais un échec : l&apos;agent la
        replanifie avec toi, sans jugement.
      </footer>

      {modal ? (
        <DeadlineModal
          key={modal.mode === "edit" ? modal.deadline.id : "new"}
          state={modal}
          todayKey={todayKey}
          onClose={() => setModal(null)}
        />
      ) : null}
    </section>
  );
}
