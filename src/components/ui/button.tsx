import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "signal"
  | "ghost"
  | "subtle"
  | "danger"
  | "link";
export type ButtonSize = "sm" | "md" | "icon" | "icon-sm";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-ink text-[#f6f7f2] hover:bg-[#2c3a37] active:bg-[#111917]",
  signal: "bg-signal text-white hover:bg-[#dc4d1f] active:bg-[#c9431a]",
  ghost:
    "border border-line bg-surface/70 text-ink hover:border-line-strong hover:bg-surface",
  subtle: "bg-surface-2 text-ink hover:bg-surface-3",
  danger: "bg-brick text-white hover:bg-[#8f323b] active:bg-[#7d2c34]",
  link: "text-cobalt underline-offset-4 hover:underline",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-10 px-4 text-sm",
  icon: "size-10 p-0",
  "icon-sm": "size-8 p-0",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-sm font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-45",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
