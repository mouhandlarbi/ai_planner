import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { ChatTriggerButton } from "@/components/chat/chat-trigger";
import { SkillsBoard } from "@/components/skills/skills-board";
import { PageHeading } from "@/components/ui/page-heading";
import { getSkills } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Projets & plan de carrière",
};

export default async function ProjetsPage() {
  const skills = getSkills().filter((skill) => skill.category === "projet");

  return (
    <div>
      <PageHeading
        kicker="Module C · Plan de carrière"
        title={
          <>
            Des projets qui avancent{" "}
            <span className="text-green">par petites étapes.</span>
          </>
        }
        description="Ton backlog de projets : des micro-étapes concrètes, une progression visible, tes réalisations et tes blocages. Aucune date « en retard » ici — seulement la prochaine petite étape. Le mentor peut croiser tes compétences pour te proposer une idée réalisable."
        actions={
          <ChatTriggerButton
            variant="ghost"
            prompt="Donne-moi une vision globale : qu'est-ce que je pourrais construire avec mes compétences ? Propose-moi une ou deux idées de projets concrets et réalisables."
          >
            <MessageCircle size={15} />
            Demander une idée au mentor
          </ChatTriggerButton>
        }
      />
      <SkillsBoard mode="projet" skills={skills} />
    </div>
  );
}
