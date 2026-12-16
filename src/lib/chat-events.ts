export type ChatEvent =
  | { type: "open" }
  | { type: "prompt"; prompt: string };

type ChatListener = (event: ChatEvent) => void;

const listeners = new Set<ChatListener>();

export function subscribeChat(listener: ChatListener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit(event: ChatEvent) {
  for (const listener of listeners) listener(event);
}

export function openChat() {
  emit({ type: "open" });
}

export function askCoach(prompt: string) {
  emit({ type: "prompt", prompt });
}
