import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { ChatTriggerButton } from "@/components/chat/chat-trigger";
import { SkillsBoard } from "@/components/skills/skills-board";
import { PageHeading } from "@/components/ui/page-heading";
import { getSkills } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Radar d'exploration",
};

export default async function RadarPage() {
  const skills = getSkills().filter((skill) => skill.category === "exploration");

  return (
    <div>
      <PageHeading
        kicker="Module D · Radar d'exploration"
        title={
          <>
            Ce qui t&apos;attire,{" "}
            <span className="text-cobalt">sans pression.</span>
          </>
        }
        description="Note les sujets qui piquent ta curiosité et où tu en es réellement. Après une ou deux sessions, le coach te demande simplement si le sujet te tient toujours à cœur — et tu peux le mettre en pause sans le moindre regret."
        actions={
          <ChatTriggerButton
            variant="ghost"
            prompt="Fais le point sur mes explorations en cours : où j'en suis, et est-ce que l'un de ces sujets mérite de devenir un favori ?"
          >
            <MessageCircle size={15} />
            Bilan avec le coach
          </ChatTriggerButton>
        }
      />
      <SkillsBoard mode="radar" skills={skills} />
    </div>
  );
}
