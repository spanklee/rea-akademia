import type { ReactNode } from "react";
import { cn } from "@/lib/format";

// Етикетите са „чипове“ с постоянни светли фонове и тъмен текст — четими във всички визуални режими.
type Tone = "violet" | "lime" | "mint" | "gray" | "danger" | "ok" | "amber";
const tones: Record<Tone, string> = {
  violet: "bg-info-soft text-info-ink",
  lime: "bg-lime-chip text-lime-chip-ink",
  mint: "bg-mint-chip text-mint-chip-ink",
  gray: "bg-neutral-soft text-neutral-ink",
  danger: "bg-overdue-soft text-overdue-ink",
  ok: "bg-done-soft text-done-ink",
  amber: "bg-soon-soft text-soon-ink",
};

export function Badge({ tone = "violet", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("chip inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}
