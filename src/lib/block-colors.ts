import type { BlockColor } from "@/lib/types";

export const BLOCK_COLOR_ORDER: BlockColor[] = [
  "cobalt",
  "green",
  "violet",
  "amber",
  "signal",
  "slate",
];

export const BLOCK_STYLES: Record<
  BlockColor,
  {
    label: string;
    soft: string;
    border: string;
    text: string;
    solid: string;
    swatch: string;
  }
> = {
  cobalt: {
    label: "Bleu",
    soft: "bg-cobalt-soft",
    border: "border-cobalt",
    text: "text-cobalt",
    solid: "bg-cobalt",
    swatch: "bg-cobalt",
  },
  green: {
    label: "Vert",
    soft: "bg-green-soft",
    border: "border-green",
    text: "text-green",
    solid: "bg-green",
    swatch: "bg-green",
  },
  violet: {
    label: "Violet",
    soft: "bg-violet-soft",
    border: "border-violet",
    text: "text-violet",
    solid: "bg-violet",
    swatch: "bg-violet",
  },
  amber: {
    label: "Ambre",
    soft: "bg-amber-soft",
    border: "border-amber",
    text: "text-amber",
    solid: "bg-amber",
    swatch: "bg-amber",
  },
  signal: {
    label: "Orange",
    soft: "bg-signal-soft",
    border: "border-signal",
    text: "text-signal",
    solid: "bg-signal",
    swatch: "bg-signal",
  },
  slate: {
    label: "Ardoise",
    soft: "bg-slate-soft",
    border: "border-slate",
    text: "text-slate",
    solid: "bg-slate",
    swatch: "bg-slate",
  },
};

export function blockStyle(color: BlockColor) {
  return BLOCK_STYLES[color] ?? BLOCK_STYLES.cobalt;
}
