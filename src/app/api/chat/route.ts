import { createGoogleGenerativeAI } from "@ai-sdk/google";
import {
  convertToModelMessages,
  stepCountIs,
  streamText,
  type UIMessage,
} from "ai";
import { buildAgentContext } from "@/lib/agent/context";
import { buildSystemPrompt } from "@/lib/agent/prompt";
import { agentTools } from "@/lib/agent/tools";
import { getAiConfig } from "@/lib/store";

export const maxDuration = 90;

export async function POST(req: Request) {
  let body: { messages?: UIMessage[] };
  try {
    body = (await req.json()) as { messages?: UIMessage[] };
  } catch {
    return Response.json({ error: "Requête invalide." }, { status: 400 });
  }

  const messages = Array.isArray(body.messages) ? body.messages : [];
  const config = getAiConfig();

  if (!config.apiKey) {
    return Response.json(
      {
        error:
          "Aucune clé Gemini n'est configurée. Ouvre les réglages pour ajouter ta clé.",
      },
      { status: 400 },
    );
  }

  const google = createGoogleGenerativeAI({ apiKey: config.apiKey });

  try {
    const result = streamText({
      model: google(config.model),
      system: buildSystemPrompt(buildAgentContext()),
      messages: convertToModelMessages(messages),
      tools: agentTools,
      stopWhen: stepCountIs(12),
      temperature: 0.6,
      maxRetries: 1,
      onError: ({ error }) => {
        console.error("[elan/chat]", error);
      },
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error("[elan/chat]", error);
    return Response.json(
      {
        error:
          "Le modèle n'a pas pu répondre. Vérifie la clé et le modèle dans les réglages.",
      },
      { status: 502 },
    );
  }
}
