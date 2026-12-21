import type { ReactNode } from "react";
import { cn } from "@/lib/format";

type Tone = "violet" | "lime" | "mint" | "gray" | "danger" | "ok" | "amber";
const tones: Record<Tone, string> = {
  violet: "bg-lavender-soft text-violet-deep",
  lime: "bg-lime-soft text-[#4d5c1c]",
  mint: "bg-mint text-[#1f5a35]",
  gray: "bg-lilac text-muted",
  danger: "bg-[#fbe9ec] text-danger",
  ok: "bg-[#e3f2e9] text-ok",
  amber: "bg-[#fbecc4] text-[#7a5a08]",
};

export function Badge({ tone = "violet", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}
