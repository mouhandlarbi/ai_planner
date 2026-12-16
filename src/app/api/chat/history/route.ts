import { ZodError } from "zod";
import { chatMessagesSchema, firstZodError } from "@/lib/schemas";
import {
  createConversation,
  getConversationMessages,
  getOrCreateConversation,
  replaceConversationMessages,
} from "@/lib/store";

export async function GET() {
  try {
    const conversation = getOrCreateConversation();
    return Response.json({
      conversationId: conversation.id,
      messages: getConversationMessages(conversation.id),
    });
  } catch (error) {
    console.error("[elan/history]", error);
    return Response.json(
      { error: "Impossible de charger la conversation." },
      { status: 500 },
    );
  }
}

export async function PUT(req: Request) {
  try {
    const data = chatMessagesSchema.parse(await req.json());
    replaceConversationMessages(data.conversationId, data.messages);
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof ZodError) {
      return Response.json({ error: firstZodError(error) }, { status: 400 });
    }
    console.error("[elan/history]", error);
    return Response.json(
      { error: "Impossible d'enregistrer la conversation." },
      { status: 500 },
    );
  }
}

export async function POST() {
  try {
    const conversation = createConversation();
    return Response.json({ conversationId: conversation.id });
  } catch (error) {
    console.error("[elan/history]", error);
    return Response.json(
      { error: "Impossible de créer une conversation." },
      { status: 500 },
    );
  }
}
