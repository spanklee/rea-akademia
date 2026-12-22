import type { ReactNode } from "react";
import { cn } from "@/lib/format";

// Етикетите са „чипове“ с постоянни светли фонове и тъмен текст — четими във всички визуални режими.
type Tone = "violet" | "lime" | "mint" | "gray" | "danger" | "ok" | "amber";
const tones: Record<Tone, string> = {
  violet: "bg-[#e4e2fa] text-[#34357a]",
  lime: "bg-[#e6f2c4] text-[#40501a]",
  mint: "bg-[#cbefd3] text-[#1a4f2e]",
  gray: "bg-[#ebebf5] text-[#3d4063]",
  danger: "bg-[#fbe9ec] text-[#9a2a3e]",
  ok: "bg-[#e3f2e9] text-[#24603c]",
  amber: "bg-[#fbecc4] text-[#5c4306]",
};

export function Badge({ tone = "violet", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("chip inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}
