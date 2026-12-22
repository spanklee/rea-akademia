"use client";

import { useState } from "react";
import { cn } from "@/lib/format";

export function CopyButton({ text, label = "Копирай", className }: { text: string; label?: string; className?: string }) {
  const [state, setState] = useState<"idle" | "ok" | "err">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("ok");
    } catch {
      setState("err");
    }
    setTimeout(() => setState("idle"), 1800);
  }
  return (
    <button
      type="button"
      onClick={copy}
      className={cn(
        "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors",
        state === "ok" ? "bg-mint text-ok" : state === "err" ? "bg-overdue-soft text-danger" : "bg-lilac text-violet hover:bg-lavender",
        className,
      )}
      aria-live="polite"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        {state === "ok" ? <path d="M5 12l5 5L20 7" /> : <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></>}
      </svg>
      {state === "ok" ? "Копирано" : state === "err" ? "Маркирайте и копирайте" : label}
    </button>
  );
}
