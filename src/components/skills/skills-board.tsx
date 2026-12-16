"use client";

import { Plus, Sparkles } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Skill, SkillStatus } from "@/lib/types";
import { SkillCard } from "./skill-card";
import { SkillModal, type SkillModalState } from "./skill-modal";

type Group = { status: SkillStatus; label: string; hint: string };

const GROUPS: Record<"radar" | "projet", Group[]> = {
  radar: [
    {
      status: "en_exploration",
      label: "En exploration",
      hint: "Des sujets qui t'attirent, à explorer sans objectif.",
    },
    {
      status: "favori",
      label: "Favoris",
      hint: "À garder sous la main.",
    },
    {
      status: "en_pause_archive",
      label: "En pause",
      hint: "Mis de côté, sans regret : rien n'est perdu.",
    },
    {
      status: "maitrise",
      label: "Maîtrisés",
      hint: "Les bases sont là, preuve à l'appui.",
    },
  ],
  projet: [
    {
      status: "favori",
      label: "Projets en cours",
      hint: "Le plan de carrière : ce que tu construis par petites étapes.",
    },
    {
      status: "en_exploration",
      label: "À défricher",
      hint: "À préciser avant d'être un vrai projet.",
    },
    {
      status: "en_pause_archive",
      label: "En pause",
      hint: "Gelés pour l'instant ; tu peux les réactiver quand tu veux.",
    },
    {
      status: "maitrise",
      label: "Aboutis",
      hint: "Ce que tu sais faire, preuve à l'appui.",
    },
  ],
};

export function SkillsBoard({
  mode,
  skills,
}: {
  mode: "radar" | "projet";
  skills: Skill[];
}) {
  const [modal, setModal] = useState<SkillModalState | null>(null);

  const groups = GROUPS[mode]
    .map((group) => ({
      ...group,
      items: skills
        .filter((skill) => skill.status === group.status)
        .sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated)),
    }))
    .filter((group) => group.items.length > 0);

  const isRadar = mode === "radar";

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
          {skills.length === 0
            ? "Aucune fiche"
            : `${skills.length} fiche${skills.length > 1 ? "s" : ""} · ${
                isRadar ? "explorations" : "projets"
              }`}
        </p>
        <Button variant="primary" onClick={() => setModal({ mode: "create" })}>
          <Plus size={16} />
          {isRadar ? "Nouvelle exploration" : "Nouveau projet"}
        </Button>
      </div>

      {groups.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line-strong bg-surface/60 px-6 py-12 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-surface-2 text-ink-2">
            <Sparkles size={20} />
          </span>
          <h2 className="mt-4 font-display text-[24px] tracking-[-0.025em]">
            {isRadar ? "Ton radar est vide." : "Aucun projet en cours."}
          </h2>
          <p className="mx-auto mt-2 max-w-[48ch] text-[13.5px] leading-relaxed text-ink-2">
            {isRadar
              ? "Dès qu'un sujet éveille ta curiosité — une vidéo, un outil, une idée — note-le ici. Tu n'as aucune obligation d'aller au bout."
              : "Un projet naît souvent d'une exploration devenue favorite. Tu peux aussi partir d'une idée et la découper en micro-étapes."}
          </p>
          <Button className="mt-5" onClick={() => setModal({ mode: "create" })}>
            <Plus size={16} />
            {isRadar ? "Ajouter une exploration" : "Créer un projet"}
          </Button>
        </div>
      ) : (
        <div className="space-y-9">
          {groups.map((group) => (
            <section key={group.status} aria-labelledby={`group-${group.status}`}>
              <div className="mb-3.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2
                  id={`group-${group.status}`}
                  className="font-display text-[22px] tracking-[-0.025em]"
                >
                  {group.label}
                </h2>
                <span className="rounded-full bg-surface-2 px-2 py-0.5 font-mono text-[10.5px] font-medium leading-tight text-ink-2">
                  {group.items.length}
                </span>
                <p className="w-full text-[12.5px] text-muted sm:w-auto">
                  {group.hint}
                </p>
              </div>
              <div className="grid items-start gap-4 md:grid-cols-2">
                {group.items.map((skill) => (
                  <SkillCard
                    key={skill.id}
                    skill={skill}
                    mode={mode}
                    onEdit={(item) => setModal({ mode: "edit", skill: item })}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {modal ? (
        <SkillModal
          key={modal.mode === "edit" ? modal.skill.id : "new"}
          state={modal}
          mode={mode}
          onClose={() => setModal(null)}
        />
      ) : null}
    </div>
  );
}
