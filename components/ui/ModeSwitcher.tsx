"use client";

import { useSyncExternalStore } from "react";
import { cn } from "@/lib/format";
import { applyMode, currentMode, MODES, type VisualMode } from "@/lib/mode";

// Превключвател на визуалния режим: Дневен кабинет / Вечерен фокус / Висок контраст.
export function ModeSwitcher({ className, compact }: { className?: string; compact?: boolean }) {
  // Режимът живее в <html data-mode> (външно състояние) — четем го чрез useSyncExternalStore.
  const mode = useSyncExternalStore<VisualMode>(
    (cb) => {
      window.addEventListener("rea:mode", cb);
      return () => window.removeEventListener("rea:mode", cb);
    },
    currentMode,
    () => "day",
  );

  return (
    <div role="radiogroup" aria-label="Визуален режим" className={cn("inline-flex items-center gap-0.5 rounded-full bg-lilac p-1", className)}>
      {MODES.map((m) => (
        <button
          key={m.id}
          type="button"
          role="radio"
          aria-checked={mode === m.id}
          title={`${m.label} — ${m.hint}`}
          aria-label={m.label}
          onClick={() => applyMode(m.id)}
          className={cn(
            "grid size-9 place-items-center rounded-full transition-colors",
            mode === m.id ? "bg-card text-violet-deep shadow-soft" : "text-ink-3 hover:text-violet-deep",
            !compact && "sm:size-9",
          )}
        >
          <ModeIcon id={m.id} />
        </button>
      ))}
    </div>
  );
}

function ModeIcon({ id }: { id: VisualMode }) {
  if (id === "day")
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <circle cx="12" cy="12" r="4.5" />
        <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
      </svg>
    );
  if (id === "evening")
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
      </svg>
    );
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v17" />
      <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" />
    </svg>
  );
}
