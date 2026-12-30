"use client";

import { useEffect, useState } from "react";
import { buildIcs, downloadIcs, type IcsEvent } from "@/lib/ics";
import { cn } from "@/lib/format";
import { Button } from "./Button";

export function CalendarIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
      <path d="M12 13.5v4M10 15.5h4" />
    </svg>
  );
}

/** „Добави в календар“ — генерира .ics локално. При блокирано изтегляне показва обяснение. */
export function CalendarButton({
  events,
  fileName,
  label = "Добави в календар",
  size = "sm",
  variant = "secondary",
  className,
}: {
  events: () => IcsEvent[];
  fileName: string;
  label?: string;
  size?: "sm" | "md";
  variant?: "secondary" | "ghost";
  className?: string;
}) {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = window.setTimeout(() => setMsg(null), 5000);
    return () => window.clearTimeout(t);
  }, [msg]);

  return (
    <span className={cn("inline-flex flex-col items-start gap-1", className)}>
      <Button
        size={size}
        variant={variant}
        onClick={(e) => {
          e.stopPropagation();
          const list = events();
          if (!list.length) return setMsg("Няма предстоящи събития за добавяне.");
          const ok = downloadIcs(buildIcs(list), fileName);
          setMsg(ok ? `Свален файл ${fileName} (${list.length} ${list.length === 1 ? "събитие" : "събития"}) — отворете го, за да се добави в календара.` : "Изтеглянето е блокирано в този преглед. Отворете сайта в отделен раздел.");
        }}
      >
        <CalendarIcon />
        {label}
      </Button>
      <span role="status" aria-live="polite" className={cn("max-w-xs text-xs text-ink-3", !msg && "sr-only")}>
        {msg ?? ""}
      </span>
    </span>
  );
}
