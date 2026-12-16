import type { Metadata } from "next";
import { SettingsView } from "@/components/settings/settings-view";
import { PageHeading } from "@/components/ui/page-heading";
import {
  getAppSettings,
  getDeadlines,
  getFixedBlocks,
  getPublicAiConfig,
  getSessionLogs,
  getSkills,
} from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Réglages",
};

export default async function ReglagesPage() {
  const settings = getAppSettings();
  const ai = getPublicAiConfig();
  const counts = {
    blocks: getFixedBlocks().length,
    deadlines: getDeadlines().length,
    skills: getSkills().length,
    logs: getSessionLogs(1000).length,
  };

  return (
    <div>
      <PageHeading
        kicker="Réglages"
        title={
          <>
            Ton espace, <span className="text-signal">tes règles.</span>
          </>
        }
        description="Clé Gemini, fuseau horaire, fin de journée et sauvegarde : tout se règle ici, en local."
      />
      <SettingsView settings={settings} ai={ai} counts={counts} />
    </div>
  );
}
