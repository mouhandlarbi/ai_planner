"use client";

import type { ReactNode } from "react";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";
import { askCoach, openChat } from "@/lib/chat-events";

export function ChatTriggerButton({
  prompt,
  children,
  variant = "ghost",
  size = "sm",
  className,
}: {
  prompt?: string;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) {
  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      onClick={() => (prompt ? askCoach(prompt) : openChat())}
    >
      {children}
    </Button>
  );
}
