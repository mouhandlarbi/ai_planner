"use client";

import { CalendarPlus, Repeat2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputClass, Label } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { createFixedBlockAction, deleteFixedBlockAction, updateFixedBlockAction } from "@/lib/actions";
import { BLOCK_COLOR_ORDER, blockStyle } from "@/lib/block-colors";
import { runAction } from "@/lib/client-action";
import { minutesFromTime } from "@/lib/time";
import { DAY_LABELS, DAY_SHORT, type BlockColor, type FixedBlock, type Weekday } from "@/lib/types";
import { cn } from "@/lib/utils";

export type BlockModalState =
  | { mode: "create" }
  | { mode: "edit"; block: FixedBlock };

const ALL_DAYS: Weekday[] = [1, 2, 3, 4, 5, 6, 7];

export function BlockModal({
  state,
  todayKey,
  onClose,
}: {
  state: BlockModalState;
  todayKey: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const editing = state.mode === "edit" ? state.block : null;

  const [title, setTitle] = useState(editing?.title ?? "");
  const [recurring, setRecurring] = useState(editing ? editing.isRecurring : true);
  const [days, setDays] = useState<Weekday[]>(editing?.daysOfWeek ?? []);
  const [date, setDate] = useState(editing?.oneOffDate ?? todayKey);
  const [startTime, setStartTime] = useState(editing?.startTime ?? "18:00");
  const [endTime, setEndTime] = useState(editing?.endTime ?? "19:00");
  const [color, setColor] = useState<BlockColor>(editing?.color ?? "cobalt");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const toggleDay = (day: Weekday) => {
    setDays((current) =>
      current.includes(day)
        ? current.filter((item) => item !== day)
        : [...current, day].sort((a, b) => a - b),
    );
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("Donne un titre au bloc (ex. Travail, Yoga, Cours).");
      return;
    }
    if (recurring && days.length === 0) {
      setError("Choisis au moins un jour de la semaine.");
      return;
    }
    if (!recurring && !date) {
      setError("Choisis la date du rendez-vous.");
      return;
    }
    if (minutesFromTime(endTime) <= minutesFromTime(startTime)) {
      setError("L'heure de fin doit être après l'heure de début.");
      return;
    }

    setPending(true);
    setError(null);
    const payload = {
      title: cleanTitle,
      startTime,
      endTime,
      color,
      daysOfWeek: recurring ? days : [],
      oneOffDate: recurring ? null : date,
    };
    const result = editing
      ? await runAction(() => updateFixedBlockAction({ id: editing.id, ...payload }))
      : await runAction(() => createFixedBlockAction(payload));
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onClose();
    router.refresh();
  };

  const handleDelete = async () => {
    if (!editing || pending) return;
    setPending(true);
    setError(null);
    const result = await runAction(() => deleteFixedBlockAction(editing.id));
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
      title={editing ? "Modifier le bloc fixe" : "Nouveau bloc fixe"}
      description="Un engagement qui contraint ton temps réel : travail, cours, rendez-vous, sport…"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Titre" htmlFor="block-title">
          <input
            id="block-title"
            className={inputClass}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Ex. Travail, Yoga, Cours particuliers"
            maxLength={140}
            autoFocus
          />
        </Field>

        <div>
          <Label>Type de bloc</Label>
          <div className="grid grid-cols-2 gap-1 rounded-md border border-line bg-canvas/60 p-1">
            <button
              type="button"
              onClick={() => setRecurring(true)}
              className={cn(
                "flex h-9 items-center justify-center gap-2 rounded-sm text-[13px] font-medium transition-colors",
                recurring
                  ? "bg-ink text-[#f4f6f0] shadow-sm"
                  : "text-ink-2 hover:text-ink",
              )}
            >
              <Repeat2 size={15} />
              Récurrent chaque semaine
            </button>
            <button
              type="button"
              onClick={() => setRecurring(false)}
              className={cn(
                "flex h-9 items-center justify-center gap-2 rounded-sm text-[13px] font-medium transition-colors",
                !recurring
                  ? "bg-ink text-[#f4f6f0] shadow-sm"
                  : "text-ink-2 hover:text-ink",
              )}
            >
              <CalendarPlus size={15} />
              Date unique
            </button>
          </div>
        </div>

        {recurring ? (
          <div>
            <Label hint={`${days.length} jour${days.length > 1 ? "s" : ""}`}>
              Jours de la semaine
            </Label>
            <div className="grid grid-cols-7 gap-1.5">
              {ALL_DAYS.map((day) => {
                const active = days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={active}
                    aria-label={DAY_LABELS[day]}
                    onClick={() => toggleDay(day)}
                    className={cn(
                      "h-10 rounded-sm border text-[12.5px] font-medium transition-colors",
                      active
                        ? "border-ink bg-ink text-[#f4f6f0]"
                        : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink",
                    )}
                  >
                    {DAY_SHORT[day]}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[
                { label: "Lun – Ven", value: [1, 2, 3, 4, 5] as Weekday[] },
                { label: "Week-end", value: [6, 7] as Weekday[] },
                { label: "Tous les jours", value: ALL_DAYS },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setDays(preset.value)}
                  className="rounded-full border border-line bg-canvas/50 px-2.5 py-1 text-[11.5px] text-ink-2 transition-colors hover:border-line-strong hover:text-ink"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <Field label="Date du rendez-vous" htmlFor="block-date">
            <input
              id="block-date"
              type="date"
              className={inputClass}
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </Field>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Début" htmlFor="block-start">
            <input
              id="block-start"
              type="time"
              className={inputClass}
              value={startTime}
              onChange={(event) => setStartTime(event.target.value)}
            />
          </Field>
          <Field label="Fin" htmlFor="block-end">
            <input
              id="block-end"
              type="time"
              className={inputClass}
              value={endTime}
              onChange={(event) => setEndTime(event.target.value)}
            />
          </Field>
        </div>

        <div>
          <Label>Couleur dans la timeline</Label>
          <div className="flex flex-wrap gap-2">
            {BLOCK_COLOR_ORDER.map((option) => {
              const style = blockStyle(option);
              const active = color === option;
              return (
                <button
                  key={option}
                  type="button"
                  aria-label={style.label}
                  aria-pressed={active}
                  title={style.label}
                  onClick={() => setColor(option)}
                  className={cn(
                    "grid size-9 place-items-center rounded-full border transition-all",
                    active
                      ? "border-ink bg-surface ring-2 ring-ink/15 ring-offset-2 ring-offset-surface"
                      : "border-transparent hover:bg-surface-2",
                  )}
                >
                  <span className={cn("size-5 rounded-full", style.swatch)} />
                </button>
              );
            })}
          </div>
        </div>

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
              Supprimer définitivement « {editing.title} » ?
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
              <Button
                size="sm"
                variant="danger"
                onClick={handleDelete}
                disabled={pending}
              >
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
                    : "Créer le bloc"}
              </Button>
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
}
