"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
  ArrowUp,
  BookOpen,
  Check,
  LoaderCircle,
  MessageCircle,
  Plus,
  Square,
  SquarePen,
  Target,
  Telescope,
  TriangleAlert,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { LogoMark } from "@/components/shell/logo";
import { subscribeChat } from "@/lib/chat-events";
import type { PublicAiConfig } from "@/lib/types";
import { cn } from "@/lib/utils";

const TOOL_LABELS: Record<string, string> = {
  get_context: "Contexte relu",
  create_fixed_block: "Bloc fixe créé",
  update_fixed_block: "Bloc fixe modifié",
  delete_fixed_block: "Bloc fixe supprimé",
  create_deadline: "Échéance créée",
  update_deadline: "Échéance modifiée",
  delete_deadline: "Échéance supprimée",
  add_subtask: "Sous-tâche ajoutée",
  toggle_subtask: "Sous-tâche mise à jour",
  delete_subtask: "Sous-tâche supprimée",
  create_skill: "Compétence ajoutée",
  update_skill: "Compétence mise à jour",
  delete_skill: "Compétence supprimée",
  add_skill_step: "Micro-étape ajoutée",
  toggle_skill_step: "Micro-étape mise à jour",
  delete_skill_step: "Micro-étape supprimée",
  log_session: "Session enregistrée",
};

type ToolLikePart = {
  type: string;
  toolCallId?: string;
  state?: string;
  output?: unknown;
  errorText?: string;
};

type ContentBlock =
  | { kind: "text"; text: string }
  | { kind: "tools"; parts: ToolLikePart[] };

const EMPTY_SUGGESTIONS: {
  icon: ReactNode;
  label: string;
  hint: string;
  prompt: string;
  autoSend: boolean;
}[] = [
  {
    icon: <Target size={17} />,
    label: "Une mission pour maintenant",
    hint: "Calée sur ton temps libre et ton énergie",
    prompt: "Je suis prêt, donne-moi une mission pour maintenant.",
    autoSend: true,
  },
  {
    icon: <BookOpen size={17} />,
    label: "Raconter un apprentissage",
    hint: "Élan le range dans ton radar sans te donner de devoirs",
    prompt: "J'ai découvert un truc aujourd'hui : ",
    autoSend: false,
  },
  {
    icon: <SquarePen size={17} />,
    label: "Bilan de session",
    hint: "Ce qui avance, ce qui reste, et la suite",
    prompt: "Je viens de finir une session. Voici ce qui s'est passé : ",
    autoSend: false,
  },
  {
    icon: <Telescope size={17} />,
    label: "Demander une vision",
    hint: "Des idées de projets qui relient tes compétences",
    prompt:
      "Donne-moi une vision globale : qu'est-ce que je pourrais construire avec mes compétences ?",
    autoSend: true,
  },
];

const QUICK_PROMPTS: {
  label: string;
  prompt: string;
  autoSend: boolean;
}[] = [
  {
    label: "Une autre mission",
    prompt: "Propose-moi une autre mission.",
    autoSend: true,
  },
  {
    label: "Bilan de session",
    prompt: "Je viens de finir une session. Voici ce qui s'est passé : ",
    autoSend: false,
  },
  {
    label: "Idées de projets",
    prompt:
      "Donne-moi une vision globale : qu'est-ce que je pourrais construire avec mes compétences ?",
    autoSend: true,
  },
];

function extractText(message: UIMessage): string {
  return message.parts
    .filter((part): part is { type: "text"; text: string } => part.type === "text")
    .map((part) => part.text)
    .join("");
}

function buildBlocks(message: UIMessage): ContentBlock[] {
  const blocks: ContentBlock[] = [];
  for (const part of message.parts) {
    if (part.type === "text") {
      const text = (part as { text?: string }).text ?? "";
      if (!text) continue;
      const last = blocks[blocks.length - 1];
      if (last?.kind === "text") last.text += text;
      else blocks.push({ kind: "text", text });
    } else if (part.type === "dynamic-tool" || part.type.startsWith("tool-")) {
      const toolPart = part as unknown as ToolLikePart;
      const last = blocks[blocks.length - 1];
      if (last?.kind === "tools") last.parts.push(toolPart);
      else blocks.push({ kind: "tools", parts: [toolPart] });
    }
  }
  return blocks;
}

function toolName(part: ToolLikePart): string {
  if (part.type.startsWith("tool-")) return part.type.slice(5);
  return (part as { toolName?: string }).toolName ?? "outil";
}

function RichLine({ line }: { line: string }) {
  const segments = line.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {segments.map((segment, index) =>
        segment.startsWith("**") && segment.endsWith("**") && segment.length > 4 ? (
          <strong key={index} className="font-semibold text-ink">
            {segment.slice(2, -2)}
          </strong>
        ) : (
          <span key={index}>{segment}</span>
        ),
      )}
    </>
  );
}

function RichText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <>
      {lines.map((line, index) => (
        <span key={index}>
          <RichLine line={line} />
          {index < lines.length - 1 ? <br /> : null}
        </span>
      ))}
    </>
  );
}

function ToolChip({ part }: { part: ToolLikePart }) {
  const name = toolName(part);
  const output = (part.output ?? null) as {
    ok?: boolean;
    message?: string;
    error?: string;
  } | null;
  const pending =
    part.state !== "output-available" && part.state !== "output-error";
  const failed =
    part.state === "output-error" || (output !== null && output.ok === false);
  const label = pending
    ? `En cours · ${TOOL_LABELS[name] ?? name}`
    : failed
      ? part.errorText ?? output?.error ?? "L'action n'a pas abouti"
      : output?.message ?? TOOL_LABELS[name] ?? "Action effectuée";

  return (
    <span
      className={cn(
        "inline-flex max-w-full items-start gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium leading-snug",
        pending && "border-cobalt/20 bg-cobalt-soft text-cobalt",
        !pending && !failed && "border-green/15 bg-green-soft/70 text-green",
        failed && "border-brick/20 bg-brick-soft text-brick",
      )}
    >
      {pending ? (
        <LoaderCircle size={13} className="mt-0.5 shrink-0 animate-spin" />
      ) : failed ? (
        <TriangleAlert size={13} className="mt-0.5 shrink-0" />
      ) : (
        <Check size={13} className="mt-0.5 shrink-0" strokeWidth={2.4} />
      )}
      <span className="min-w-0 break-words text-left">{label}</span>
    </span>
  );
}

function TypingDots() {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-3 py-2"
      aria-label="Élan écrit"
    >
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className="size-1.5 animate-bounce rounded-full bg-ink-2/70"
          style={{ animationDelay: `${index * 140}ms` }}
        />
      ))}
    </span>
  );
}

function AssistantMessage({ message }: { message: UIMessage }) {
  const blocks = buildBlocks(message);
  if (blocks.length === 0) return null;
  return (
    <div className="flex max-w-[96%] flex-col gap-2">
      {blocks.map((block, index) =>
        block.kind === "tools" ? (
          <div key={index} className="flex flex-wrap gap-1.5">
            {block.parts.map((part, partIndex) => (
              <ToolChip key={part.toolCallId ?? partIndex} part={part} />
            ))}
          </div>
        ) : (
          <div
            key={index}
            className="whitespace-pre-wrap break-words text-[14.5px] leading-[1.65] text-ink"
          >
            <RichText text={block.text} />
          </div>
        ),
      )}
    </div>
  );
}

function parseError(error: Error): string {
  const raw = error.message || "";
  try {
    const parsed = JSON.parse(raw) as { error?: string; message?: string };
    if (typeof parsed.error === "string" && parsed.error) return parsed.error;
    if (typeof parsed.message === "string" && parsed.message) return parsed.message;
  } catch {
    // message brut
  }
  if (/Aucune clé/i.test(raw)) {
    return "Aucune clé Gemini n'est configurée. Ajoute-la dans les réglages.";
  }
  if (/quota|429|resource_exhausted|rate/i.test(raw)) {
    return "Le modèle est momentanément limité. Réessaie dans un instant ou change de modèle dans les réglages.";
  }
  if (/api[ _-]?key|401|403|permission|unauthor/i.test(raw)) {
    return "La clé Gemini a été refusée. Vérifie-la dans les réglages.";
  }
  if (/fetch|network|failed|connexion/i.test(raw)) {
    return "Connexion impossible. Vérifie le réseau puis réessaie.";
  }
  return "Le coach n'a pas pu répondre. Vérifie la clé et le modèle dans les réglages.";
}

export function ChatDock({
  ai,
  open,
  onOpen,
  onClose,
}: {
  ai: PublicAiConfig;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [loaded, setLoaded] = useState(false);
  const conversationIdRef = useRef<string | null>(null);
  const sentRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const transport = useMemo(
    () => new DefaultChatTransport<UIMessage>({ api: "/api/chat" }),
    [],
  );

  const persist = useCallback(async (incoming: UIMessage[]) => {
    try {
      let conversationId = conversationIdRef.current;
      if (!conversationId) {
        const response = await fetch("/api/chat/history");
        if (!response.ok) return;
        const data = (await response.json()) as { conversationId?: string };
        conversationId = data.conversationId ?? null;
        conversationIdRef.current = conversationId;
      }
      if (!conversationId) return;
      await fetch("/api/chat/history", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId,
          messages: incoming.map((message) => ({
            id: message.id,
            role: message.role,
            parts: message.parts,
          })),
        }),
      });
    } catch (error) {
      console.warn("[elan/chat] historique non enregistré", error);
    }
  }, []);

  const { messages, sendMessage, status, stop, error, setMessages, clearError } =
    useChat<UIMessage>({
      transport,
      onFinish: ({ messages: finished }) => {
        void persist(finished);
        router.refresh();
      },
      onError: (chatError) => {
        console.error("[elan/chat]", chatError);
      },
    });

  const busy = status === "submitted" || status === "streaming";

  // Chargement de la conversation persistée
  useEffect(() => {
    let cancelled = false;
    fetch("/api/chat/history")
      .then((response) => (response.ok ? response.json() : null))
      .then(
        (data: {
          conversationId?: string;
          messages?: { id: string; role: string; parts: unknown[] }[];
        } | null) => {
          if (cancelled || !data) return;
          if (data.conversationId) conversationIdRef.current = data.conversationId;
          if (!sentRef.current && Array.isArray(data.messages) && data.messages.length > 0) {
            setMessages(data.messages as unknown as UIMessage[]);
          }
        },
      )
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [setMessages]);

  const sendText = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text) return;
      if (!ai.hasKey) {
        setInput((previous) => (previous.trim() ? previous : text));
        return;
      }
      if (busy) {
        setInput((previous) => (previous.trim() ? `${previous.trim()} ${text}` : text));
        return;
      }
      sentRef.current = true;
      clearError();
      setInput("");
      void sendMessage({ text });
    },
    [ai.hasKey, busy, clearError, sendMessage],
  );

  const sendRef = useRef(sendText);
  sendRef.current = sendText;

  // Événements globaux (boutons « Demander au coach »)
  useEffect(() => {
    return subscribeChat((event) => {
      if (event.type === "open") {
        onOpen();
        return;
      }
      onOpen();
      sendRef.current(event.prompt);
    });
  }, [onOpen]);

  // Échap ferme le panneau
  useEffect(() => {
    if (!open) return;
    const handleKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  // Focus sur le champ à l'ouverture (desktop)
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      if (window.matchMedia("(min-width: 1024px)").matches) {
        inputRef.current?.focus();
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [open]);

  // Ajustement automatique de la hauteur du champ
  useEffect(() => {
    const element = inputRef.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 150)}px`;
  }, [input, open]);

  // Défilement automatique vers le bas
  const lastMessage = messages[messages.length - 1];
  useEffect(() => {
    if (!open) return;
    const element = scrollRef.current;
    if (!element) return;
    const frame = window.requestAnimationFrame(() => {
      element.scrollTop = element.scrollHeight;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open, messages, status, lastMessage]);

  const handleNewConversation = useCallback(async () => {
    if (busy || !loaded) return;
    try {
      const response = await fetch("/api/chat/history", { method: "POST" });
      if (!response.ok) return;
      const data = (await response.json()) as { conversationId?: string };
      if (!data.conversationId) return;
      conversationIdRef.current = data.conversationId;
      sentRef.current = true;
      clearError();
      setMessages([]);
      setInput("");
      inputRef.current?.focus();
    } catch {
      // silencieux : la conversation en cours reste utilisable
    }
  }, [busy, clearError, loaded, setMessages]);

  const handleSubmit = (event?: FormEvent) => {
    event?.preventDefault();
    if (busy) return;
    sendText(input);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      handleSubmit();
    }
  };

  const lastHasText = lastMessage ? extractText(lastMessage).trim().length > 0 : false;
  const showTyping =
    busy && (!lastMessage || lastMessage.role === "user" || !lastHasText);

  const applySuggestion = (suggestion: (typeof EMPTY_SUGGESTIONS)[number]) => {
    if (suggestion.autoSend) {
      sendText(suggestion.prompt);
      return;
    }
    setInput(suggestion.prompt);
    window.setTimeout(() => {
      const element = inputRef.current;
      if (!element) return;
      element.focus();
      const end = element.value.length;
      element.setSelectionRange(end, end);
    }, 30);
  };

  const applyQuickPrompt = (quick: (typeof QUICK_PROMPTS)[number]) => {
    if (quick.autoSend) {
      sendText(quick.prompt);
      return;
    }
    applySuggestion({ ...quick, hint: "", icon: null });
  };

  const statusLabel = !ai.hasKey
    ? "clé Gemini manquante"
    : busy
      ? status === "submitted"
        ? "Élan prépare sa réponse…"
        : "Élan écrit…"
      : error
        ? "réponse interrompue"
        : `prêt · ${ai.model}`;

  return (
    <>
      <div
        aria-hidden
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-40 bg-ink/35 backdrop-blur-[2px] transition-opacity duration-200 lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      <aside
        aria-label="Coach Élan"
        aria-hidden={!open}
        inert={!open ? true : undefined}
        className={cn(
          "fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-surface transition-transform duration-300 ease-[cubic-bezier(0.22,0.8,0.3,1)] lg:w-[452px] lg:border-l lg:border-line lg:shadow-[var(--shadow-drawer)]",
          open ? "translate-x-0" : "pointer-events-none translate-x-full",
        )}
      >
        {/* En-tête */}
        <header className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3.5 sm:px-5">
          <LogoMark className="size-9" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-display text-[19px] font-semibold leading-none tracking-[-0.03em]">
                Élan
              </span>
              <span className="rounded-full bg-ink px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-[#f4f6f0]">
                coach
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-[12px] text-muted">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  !ai.hasKey
                    ? "bg-signal"
                    : busy
                      ? "animate-pulse bg-cobalt"
                      : error
                        ? "bg-amber"
                        : "bg-green",
                )}
              />
              <span className="truncate">{statusLabel}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleNewConversation}
            disabled={busy || !loaded}
            title="Nouvelle conversation"
            aria-label="Nouvelle conversation"
            className="grid size-9 shrink-0 place-items-center rounded-sm text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-40"
          >
            <Plus size={18} />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le coach"
            className="grid size-9 shrink-0 place-items-center rounded-sm text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <X size={19} />
          </button>
        </header>

        {/* Messages */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-5"
        >
          {!ai.hasKey ? (
            <div className="mb-4 flex items-start gap-2.5 rounded-md border border-amber/25 bg-amber-soft/70 px-3.5 py-3 text-[13px] leading-relaxed text-ink">
              <TriangleAlert size={16} className="mt-0.5 shrink-0 text-amber" />
              <div>
                Aucune clé Gemini n&apos;est configurée. Ajoute-la dans les{" "}
                <Link
                  href="/reglages"
                  onClick={onClose}
                  className="font-medium text-ink underline underline-offset-4"
                >
                  réglages
                </Link>{" "}
                pour discuter avec le coach.
              </div>
            </div>
          ) : null}

          {loaded && messages.length === 0 ? (
            <div className="flex min-h-full flex-col justify-center py-4">
              <LogoMark className="size-12" />
              <h3 className="mt-4 font-display text-[27px] leading-[1.05] tracking-[-0.03em]">
                Par quoi on commence&nbsp;?
              </h3>
              <p className="mt-2.5 max-w-[36ch] text-[13.5px] leading-relaxed text-ink-2">
                Élan connaît ton agenda, tes échéances et tes projets. Il écrit
                dans ta base uniquement à partir de ce que tu lui dis.
              </p>

              <div className="mt-5 flex flex-col gap-2">
                {EMPTY_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion.label}
                    type="button"
                    disabled={!ai.hasKey}
                    onClick={() => applySuggestion(suggestion)}
                    className="group flex items-center gap-3 rounded-md border border-line bg-canvas/50 px-3.5 py-3 text-left transition-colors hover:border-line-strong hover:bg-canvas disabled:opacity-50"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-sm bg-surface text-ink-2 shadow-[0_1px_0_var(--line)] transition-colors group-hover:bg-ink group-hover:text-signal">
                      {suggestion.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-medium leading-tight text-ink">
                        {suggestion.label}
                      </span>
                      <span className="mt-0.5 block text-[12px] leading-snug text-muted">
                        {suggestion.hint}
                      </span>
                    </span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={!ai.hasKey}
                onClick={() => sendText("Je suis fatigué, je fais quoi ?")}
                className="mt-4 self-start text-[12.5px] text-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink disabled:opacity-50"
              >
                Plutôt fatigué aujourd&apos;hui ? Je suis fatigué, je fais quoi&nbsp;?
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {messages.map((message) => {
                if (message.role === "user") {
                  const text = extractText(message);
                  return (
                    <div key={message.id} className="flex justify-end">
                      <div className="max-w-[86%] whitespace-pre-wrap break-words rounded-lg rounded-br-sm bg-ink px-4 py-2.5 text-[14px] leading-relaxed text-[#f4f6f0]">
                        {text}
                      </div>
                    </div>
                  );
                }
                if (message.role !== "assistant") return null;
                return (
                  <div key={message.id} className="flex gap-2.5">
                    <div className="mt-0.5 shrink-0">
                      <LogoMark className="size-6" />
                    </div>
                    <AssistantMessage message={message} />
                  </div>
                );
              })}

              {showTyping ? (
                <div className="flex gap-2.5">
                  <div className="shrink-0">
                    <LogoMark className="size-6" />
                  </div>
                  <TypingDots />
                </div>
              ) : null}

              {error ? (
                <div className="flex items-start gap-2.5 rounded-md border border-brick/20 bg-brick-soft/60 px-3.5 py-3 text-[13px] leading-relaxed text-ink">
                  <MessageCircle size={15} className="mt-0.5 shrink-0 text-brick" />
                  <div>
                    {parseError(error)}
                    {messages.some((message) => message.role === "user") && !busy ? (
                      <button
                        type="button"
                        onClick={() => {
                          const lastUser = [...messages]
                            .reverse()
                            .find((message) => message.role === "user");
                          if (!lastUser) return;
                          sentRef.current = true;
                          clearError();
                          setMessages((current) =>
                            current.filter((message) => message.id !== lastUser.id),
                          );
                          void sendMessage({ text: extractText(lastUser) });
                        }}
                        className="ml-1 font-medium underline underline-offset-4 hover:text-brick"
                      >
                        Réessayer
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Raccourcis + saisie */}
        <div className="border-t border-line bg-surface px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 sm:px-5">
          {messages.length > 0 && ai.hasKey && !busy ? (
            <div className="scrollbar-none -mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
              {QUICK_PROMPTS.map((quick) => (
                <button
                  key={quick.label}
                  type="button"
                  onClick={() => applyQuickPrompt(quick)}
                  className="shrink-0 rounded-full border border-line bg-canvas/60 px-3 py-1.5 text-[12px] font-medium text-ink-2 transition-colors hover:border-line-strong hover:text-ink"
                >
                  {quick.label}
                </button>
              ))}
            </div>
          ) : null}

          <form
            onSubmit={handleSubmit}
            className="flex items-end gap-2 rounded-md border border-line bg-canvas/60 p-1.5 pl-3 transition-colors focus-within:border-cobalt/60 focus-within:bg-surface focus-within:ring-2 focus-within:ring-cobalt/10"
          >
            <textarea
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              disabled={!ai.hasKey}
              placeholder={
                ai.hasKey
                  ? "Écris à Élan…"
                  : "Ajoute une clé Gemini dans les réglages"
              }
              aria-label="Message au coach"
              className="max-h-[150px] min-h-[38px] flex-1 resize-none bg-transparent py-2 text-[14px] leading-relaxed text-ink outline-none placeholder:text-muted/80 disabled:cursor-not-allowed"
            />
            {busy ? (
              <button
                type="button"
                onClick={() => stop()}
                aria-label="Arrêter la réponse"
                className="grid size-10 shrink-0 place-items-center rounded-sm bg-ink text-[#f4f6f0] transition-colors hover:bg-[#2c3a37]"
              >
                <Square size={14} fill="currentColor" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!ai.hasKey || input.trim().length === 0}
                aria-label="Envoyer le message"
                className="grid size-10 shrink-0 place-items-center rounded-sm bg-signal text-white transition-colors hover:bg-[#dc4d1f] disabled:bg-surface-3 disabled:text-muted"
              >
                <ArrowUp size={18} strokeWidth={2.4} />
              </button>
            )}
          </form>
          <p className="mt-2 hidden text-center text-[11px] text-muted sm:block">
            Entrée pour envoyer · Maj+Entrée pour aller à la ligne
          </p>
        </div>
      </aside>
    </>
  );
}
