"use client";

import {
  Check,
  Clock3,
  Database,
  Download,
  KeyRound,
  Layers,
  LoaderCircle,
  LockKeyhole,
  RefreshCw,
  Sparkles,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputClass, selectClass } from "@/components/ui/field";
import {
  clearDataAction,
  saveSettingsAction,
  testConnectionAction,
} from "@/lib/actions";
import { runAction } from "@/lib/client-action";
import type { AppSettings, PublicAiConfig } from "@/lib/types";
import { cn } from "@/lib/utils";

const TIMEZONES = [
  "Africa/Casablanca",
  "Europe/Paris",
  "Europe/Brussels",
  "Europe/Geneva",
  "Europe/London",
  "Africa/Algiers",
  "Africa/Tunis",
  "Africa/Dakar",
  "Africa/Abidjan",
  "Indian/Reunion",
  "America/Montreal",
  "America/New_York",
  "Asia/Dubai",
  "UTC",
];

const MODEL_SUGGESTIONS = ["gemini-3.1-flash-lite", "gemini-3.6-flash"];

const COACH_MODES = [
  {
    title: "Mission à la demande",
    trigger: "« Je suis prêt, donne-moi une mission. »",
    text: "Une seule mission concrète, 45 à 90 minutes maximum, calée sur ton temps libre réel et ton énergie.",
  },
  {
    title: "Capture spontanée",
    trigger: "« J'ai commencé une vidéo sur n8n, j'en ai fait les trois quarts… »",
    text: "Élan range l'apprentissage dans ton radar, note ta progression réelle et ne te donne aucun devoir.",
  },
  {
    title: "Compte-rendu & tri d'intérêt",
    trigger: "« Je viens de finir… » ou « Bilan. »",
    text: "Il met à jour la progression, les blocages, puis demande si le sujet te tient toujours à cœur après 1 ou 2 sessions.",
  },
  {
    title: "Mentor & vision",
    trigger: "« Qu'est-ce que je pourrais construire ? »",
    text: "Il croise tes compétences pour proposer des idées de projets concrets, prêts à rejoindre ton backlog.",
  },
];

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function PanelHeader({
  icon,
  kicker,
  title,
  description,
}: {
  icon: React.ReactNode;
  kicker: string;
  title: string;
  description?: string;
}) {
  return (
    <header className="border-b border-line px-4 py-4 sm:px-5">
      <div className="flex items-center gap-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted">
        {icon}
        {kicker}
      </div>
      <h2 className="mt-1.5 font-display text-[23px] leading-tight tracking-[-0.025em]">
        {title}
      </h2>
      {description ? (
        <p className="mt-1.5 max-w-[62ch] text-[13px] leading-relaxed text-ink-2">
          {description}
        </p>
      ) : null}
    </header>
  );
}

function Feedback({
  tone,
  children,
}: {
  tone: "ok" | "error" | "info";
  children: React.ReactNode;
}) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-sm border px-3 py-2.5 text-[12.5px] leading-relaxed text-ink",
        tone === "ok" && "border-green/20 bg-green-soft/70",
        tone === "error" && "border-brick/25 bg-brick-soft/70",
        tone === "info" && "border-line bg-canvas/60 text-ink-2",
      )}
    >
      {tone === "ok" ? (
        <Check size={14} strokeWidth={2.6} className="mt-0.5 shrink-0 text-green" />
      ) : tone === "error" ? (
        <TriangleAlert size={14} className="mt-0.5 shrink-0 text-brick" />
      ) : null}
      <span>{children}</span>
    </p>
  );
}

export function SettingsView({
  settings,
  ai,
  counts,
}: {
  settings: AppSettings;
  ai: PublicAiConfig;
  counts: { blocks: number; deadlines: number; skills: number; logs: number };
}) {
  const router = useRouter();

  // --- Coach IA
  const [model, setModel] = useState(settings.model);
  const [apiKey, setApiKey] = useState("");
  const [savingAi, setSavingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [removeKeyConfirm, setRemoveKeyConfirm] = useState(false);
  const [removingKey, setRemovingKey] = useState(false);
  const [keyNotice, setKeyNotice] = useState<string | null>(null);

  // --- Préférences
  const [timezone, setTimezone] = useState(settings.timezone);
  const [dayEnd, setDayEnd] = useState(settings.dayEnd);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsError, setPrefsError] = useState<string | null>(null);
  const [prefsNotice, setPrefsNotice] = useState<string | null>(null);

  // --- Données
  const [clearConfirm, setClearConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [dataNotice, setDataNotice] = useState<string | null>(null);

  // --- PWA
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(
    null,
  );
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(display-mode: standalone)").matches
    ) {
      setInstalled(true);
    }
    const handlePrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", handlePrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handlePrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const zones = TIMEZONES.includes(settings.timezone)
    ? TIMEZONES
    : [settings.timezone, ...TIMEZONES];

  const handleSaveAi = async (event: FormEvent) => {
    event.preventDefault();
    if (savingAi) return;
    setAiError(null);
    setAiNotice(null);
    setKeyNotice(null);
    setTestResult(null);
    const cleanModel = model.trim();
    if (!cleanModel) {
      setAiError("Indique le modèle Gemini à utiliser (ex. gemini-3.6-flash).");
      return;
    }
    setSavingAi(true);
    const payload: { model: string; apiKey?: string } = { model: cleanModel };
    if (apiKey.trim()) payload.apiKey = apiKey.trim();
    const result = await runAction(() => saveSettingsAction(payload));
    setSavingAi(false);
    if (!result.ok) {
      setAiError(result.error);
      return;
    }
    setApiKey("");
    setAiNotice(
      payload.apiKey
        ? "Clé API et modèle enregistrés. Le coach est prêt."
        : "Modèle enregistré.",
    );
    router.refresh();
  };

  const handleTest = async () => {
    if (testing) return;
    setTesting(true);
    setTestResult(null);
    setAiError(null);
    try {
      const result = await testConnectionAction({
        model: model.trim() || undefined,
        apiKey: apiKey.trim() || undefined,
      });
      if (result.ok) {
        setTestResult({
          ok: true,
          message: `Connexion réussie — le modèle répond « ${result.message} ».`,
        });
      } else {
        setTestResult({ ok: false, message: result.error });
      }
    } catch {
      setTestResult({
        ok: false,
        message: "Le serveur n'a pas répondu. Réessaie dans un instant.",
      });
    }
    setTesting(false);
  };

  const handleRemoveKey = async () => {
    if (removingKey) return;
    setRemovingKey(true);
    setAiError(null);
    setAiNotice(null);
    setKeyNotice(null);
    setTestResult(null);
    const result = await runAction(() => saveSettingsAction({ apiKey: "" }));
    setRemovingKey(false);
    if (!result.ok) {
      setAiError(result.error);
      return;
    }
    setRemoveKeyConfirm(false);
    setKeyNotice("Clé enregistrée supprimée.");
    router.refresh();
  };

  const handleSavePrefs = async (event: FormEvent) => {
    event.preventDefault();
    if (savingPrefs) return;
    setPrefsError(null);
    setPrefsNotice(null);
    setSavingPrefs(true);
    const result = await runAction(() =>
      saveSettingsAction({ timezone, dayEnd }),
    );
    setSavingPrefs(false);
    if (!result.ok) {
      setPrefsError(result.error);
      return;
    }
    setPrefsNotice("Préférences de temps enregistrées.");
    router.refresh();
  };

  const handleClearData = async () => {
    if (clearing) return;
    setClearing(true);
    setDataError(null);
    setDataNotice(null);
    const result = await runAction(() => clearDataAction());
    setClearing(false);
    if (!result.ok) {
      setDataError(result.error);
      return;
    }
    setClearConfirm(false);
    setDataNotice(
      "Blocs, échéances, compétences, sessions et conversations ont été effacés. Tes réglages (clé, fuseau, fin de journée) sont conservés.",
    );
    router.refresh();
  };

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice.catch(() => null);
    if (choice?.outcome === "accepted") setInstalled(true);
    setInstallPrompt(null);
  };

  const keySourceLabel = !ai.hasKey
    ? "Aucune clé active"
    : ai.keySource === "settings"
      ? "Clé enregistrée dans l'application"
      : "Clé lue depuis .env.local";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_336px] lg:items-start">
      <div className="min-w-0 space-y-6">
        {/* Coach IA */}
        <section className="rounded-md border border-line bg-surface shadow-[var(--shadow-soft)]">
          <PanelHeader
            icon={<KeyRound size={13} />}
            kicker="Coach IA"
            title="Connexion Gemini"
            description="La clé reste sur ton serveur local : elle n'est jamais renvoyée au navigateur ni affichée en clair."
          />
          <div className="space-y-5 px-4 py-5 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-canvas/55 px-3.5 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-full",
                    ai.hasKey
                      ? "bg-green-soft text-green"
                      : "bg-signal-soft text-signal",
                  )}
                >
                  {ai.hasKey ? <Check size={16} strokeWidth={2.6} /> : <TriangleAlert size={15} />}
                </span>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-medium leading-tight text-ink">
                    {keySourceLabel}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-muted">
                    {ai.hasKey
                      ? `${ai.keyHint ?? "••••"} · modèle ${ai.model}`
                      : "Le coach a besoin d'une clé pour répondre"}
                  </p>
                </div>
              </div>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-[12px] font-medium text-cobalt underline-offset-4 hover:underline"
              >
                Obtenir une clé gratuite
              </a>
            </div>

            <form onSubmit={handleSaveAi} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Modèle Gemini" htmlFor="settings-model">
                  <input
                    id="settings-model"
                    list="model-suggestions"
                    className={inputClass}
                    value={model}
                    onChange={(event) => setModel(event.target.value)}
                    placeholder="gemini-3.1-flash-lite"
                    maxLength={140}
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <datalist id="model-suggestions">
                    {MODEL_SUGGESTIONS.map((item) => (
                      <option key={item} value={item} />
                    ))}
                  </datalist>
                  <p className="mt-1.5 text-[11.5px] leading-snug text-muted">
                    Recommandé : <span className="font-mono">gemini-3.1-flash-lite</span>{" "}
                    (très rapide, tool calling fiable). Alternative plus
                    réfléchie mais plus lente :{" "}
                    <span className="font-mono">gemini-3.6-flash</span>.
                  </p>
                </Field>

                <Field
                  label="Clé API Gemini"
                  hint={
                    ai.keySource === "settings" && ai.hasKey
                      ? "laisser vide pour conserver"
                      : "stockée localement"
                  }
                  htmlFor="settings-key"
                >
                  <div className="relative">
                    <LockKeyhole
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                    />
                    <input
                      id="settings-key"
                      type="password"
                      className={cn(inputClass, "pl-9")}
                      value={apiKey}
                      onChange={(event) => setApiKey(event.target.value)}
                      placeholder={
                        ai.hasKey
                          ? "Nouvelle clé (optionnel)"
                          : "AQ.Ab8…"
                      }
                      maxLength={600}
                      autoComplete="off"
                      spellCheck={false}
                    />
                  </div>
                  <p className="mt-1.5 text-[11.5px] leading-snug text-muted">
                    Colle ici la clé générée sur Google AI Studio. Elle est
                    enregistrée dans la base SQLite locale.
                  </p>
                </Field>
              </div>

              {aiError ? <Feedback tone="error">{aiError}</Feedback> : null}
              {aiNotice ? <Feedback tone="ok">{aiNotice}</Feedback> : null}
              {keyNotice ? <Feedback tone="info">{keyNotice}</Feedback> : null}
              {testResult ? (
                <Feedback tone={testResult.ok ? "ok" : "error"}>
                  {testResult.message}
                </Feedback>
              ) : null}

              <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
                <Button type="submit" variant="primary" disabled={savingAi}>
                  {savingAi ? (
                    <LoaderCircle size={15} className="animate-spin" />
                  ) : null}
                  {savingAi ? "Enregistrement…" : "Enregistrer"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleTest}
                  disabled={testing}
                >
                  {testing ? (
                    <LoaderCircle size={15} className="animate-spin" />
                  ) : (
                    <RefreshCw size={15} />
                  )}
                  {testing ? "Test en cours…" : "Tester la connexion"}
                </Button>
              </div>
            </form>

            {ai.keySource === "settings" ? (
              <div className="border-t border-line pt-4">
                {removeKeyConfirm ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-brick/25 bg-brick-soft/60 px-3 py-2.5">
                    <span className="text-[12.5px] text-ink">
                      Supprimer la clé enregistrée dans l&apos;application&nbsp;?
                    </span>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setRemoveKeyConfirm(false)}
                        disabled={removingKey}
                      >
                        Annuler
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={handleRemoveKey}
                        disabled={removingKey}
                      >
                        {removingKey ? "Suppression…" : "Supprimer la clé"}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setRemoveKeyConfirm(true)}
                    className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-brick underline-offset-4 hover:underline"
                  >
                    <Trash2 size={14} />
                    Supprimer la clé enregistrée
                  </button>
                )}
              </div>
            ) : null}
          </div>
        </section>

        {/* Temps */}
        <section className="rounded-md border border-line bg-surface shadow-[var(--shadow-soft)]">
          <PanelHeader
            icon={<Clock3 size={13} />}
            kicker="Temps & disponibilité"
            title="Ton fuseau, ta fin de journée"
            description="Élan utilise ces réglages pour calculer l'heure réelle, tes créneaux libres et les échéances."
          />
          <form
            onSubmit={handleSavePrefs}
            className="space-y-4 px-4 py-5 sm:px-5"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Fuseau horaire" htmlFor="settings-timezone">
                <select
                  id="settings-timezone"
                  className={selectClass}
                  value={timezone}
                  onChange={(event) => setTimezone(event.target.value)}
                >
                  {zones.map((zone) => (
                    <option key={zone} value={zone}>
                      {zone}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11.5px] leading-snug text-muted">
                  Détecté automatiquement du navigateur à la première visite.
                </p>
              </Field>
              <Field label="Fin de journée" htmlFor="settings-dayend">
                <input
                  id="settings-dayend"
                  type="time"
                  className={inputClass}
                  value={dayEnd}
                  onChange={(event) => setDayEnd(event.target.value)}
                />
                <p className="mt-1.5 text-[11.5px] leading-snug text-muted">
                  Après cette heure, Élan considère la journée bouclée et ne
                  propose plus de nouveau créneau.
                </p>
              </Field>
            </div>

            {prefsError ? <Feedback tone="error">{prefsError}</Feedback> : null}
            {prefsNotice ? <Feedback tone="ok">{prefsNotice}</Feedback> : null}

            <div className="border-t border-line pt-4">
              <Button type="submit" variant="primary" disabled={savingPrefs}>
                {savingPrefs ? "Enregistrement…" : "Enregistrer les préférences"}
              </Button>
            </div>
          </form>
        </section>

        {/* Données */}
        <section className="rounded-md border border-line bg-surface shadow-[var(--shadow-soft)]">
          <PanelHeader
            icon={<Database size={13} />}
            kicker="Données locales"
            title="Export & remise à zéro"
            description="Tout vit dans data/aiplanner.db sur cette machine : aucun compte, aucun cloud, aucune télémétrie."
          />
          <div className="space-y-4 px-4 py-5 sm:px-5">
            <p className="font-mono text-[11.5px] leading-relaxed text-muted">
              {counts.blocks} bloc{counts.blocks > 1 ? "s" : ""} fixe
              {counts.blocks > 1 ? "s" : ""} · {counts.deadlines} échéance
              {counts.deadlines > 1 ? "s" : ""} · {counts.skills} fiche
              {counts.skills > 1 ? "s" : ""} · {counts.logs} session
              {counts.logs > 1 ? "s" : ""}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href="/api/export"
                download
                className="inline-flex h-10 select-none items-center justify-center gap-2 whitespace-nowrap rounded-sm bg-ink px-4 text-sm font-medium text-[#f6f7f2] transition-colors hover:bg-[#2c3a37]"
              >
                <Download size={16} />
                Exporter en JSON
              </a>
              {!clearConfirm ? (
                <button
                  type="button"
                  onClick={() => {
                    setClearConfirm(true);
                    setDataNotice(null);
                    setDataError(null);
                  }}
                  className="inline-flex h-10 items-center gap-2 rounded-sm px-3 text-[13.5px] font-medium text-brick underline-offset-4 transition-colors hover:bg-brick-soft/60"
                >
                  <Trash2 size={15} />
                  Effacer toutes les données
                </button>
              ) : null}
            </div>

            {clearConfirm ? (
              <div className="rounded-md border border-brick/25 bg-brick-soft/55 px-3.5 py-3">
                <p className="text-[13px] font-medium text-ink">
                  Effacer blocs, échéances, compétences, sessions et conversations&nbsp;?
                </p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">
                  Cette action est définitive et ne peut pas être annulée. Pense
                  à exporter avant. Tes réglages (clé, fuseau, fin de journée)
                  sont conservés.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setClearConfirm(false)}
                    disabled={clearing}
                  >
                    Annuler
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={handleClearData}
                    disabled={clearing}
                  >
                    {clearing ? "Effacement…" : "Oui, tout effacer"}
                  </Button>
                </div>
              </div>
            ) : null}

            {dataError ? <Feedback tone="error">{dataError}</Feedback> : null}
            {dataNotice ? <Feedback tone="ok">{dataNotice}</Feedback> : null}
          </div>
        </section>
      </div>

      {/* Colonne latérale */}
      <div className="min-w-0 space-y-6">
        <section className="rounded-md border border-line bg-ink p-5 text-[#f4f6f0] shadow-[var(--shadow-soft)]">
          <div className="flex items-center gap-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#f4f6f0]/60">
            <Sparkles size={13} className="text-signal" />
            Mode d&apos;emploi
          </div>
          <h2 className="mt-1.5 font-display text-[23px] leading-tight tracking-[-0.025em] text-[#f6f7f2]">
            Les quatre façons de parler à Élan
          </h2>
          <ol className="mt-4 space-y-4">
            {COACH_MODES.map((mode, index) => (
              <li key={mode.title} className="flex gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full border border-white/15 bg-white/[0.06] font-mono text-[10.5px] font-semibold text-[#f4f6f0]/80">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-medium leading-tight text-[#f6f7f2]">
                    {mode.title}
                  </p>
                  <p className="mt-1 text-[12px] italic leading-snug text-[#f4f6f0]/60">
                    {mode.trigger}
                  </p>
                  <p className="mt-1 text-[12px] leading-relaxed text-[#f4f6f0]/72">
                    {mode.text}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-5 border-t border-white/10 pt-3.5 text-[12px] leading-relaxed text-[#f4f6f0]/60">
            Une seule mission à la fois, jamais de culpabilité, et un pivot
            possible à tout moment sans justification.
          </p>
        </section>

        <section className="rounded-md border border-line bg-surface p-5 shadow-[var(--shadow-soft)]">
          <div className="flex items-center gap-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted">
            <Layers size={13} />
            Application installable
          </div>
          <h2 className="mt-1.5 font-display text-[21px] leading-tight tracking-[-0.025em]">
            Élan sur ton écran d&apos;accueil
          </h2>
          <p className="mt-2 text-[12.5px] leading-relaxed text-ink-2">
            Élan est une PWA : installe-la depuis ton navigateur pour l&apos;ouvrir
            en plein écran, comme une application.
          </p>
          {installed ? (
            <p className="mt-3 flex items-center gap-2 rounded-sm bg-green-soft/70 px-3 py-2 text-[12.5px] font-medium text-green">
              <Check size={14} strokeWidth={2.6} />
              Élan est déjà installée sur cet appareil.
            </p>
          ) : installPrompt ? (
            <Button className="mt-3 w-full" variant="primary" onClick={handleInstall}>
              <Download size={15} />
              Installer l&apos;application
            </Button>
          ) : (
            <p className="mt-3 rounded-sm border border-line bg-canvas/55 px-3 py-2.5 text-[12px] leading-relaxed text-ink-2">
              Dans Chrome ou Edge : menu{" "}
              <span className="font-medium text-ink">« Installer l&apos;application »</span>.
              Sur iPhone (Safari) :{" "}
              <span className="font-medium text-ink">Partager → Sur l&apos;écran d&apos;accueil</span>.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
