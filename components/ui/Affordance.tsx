import { cn } from "@/lib/format";

// Видими индикатори за действие и за неактивни елементи — премахват „скритата“ интерактивност.

/** Малък pill вдясно на кликаема карта: „Отвори“ / „Детайли“ / „Скрий“, с шеврон. */
export function ActionHint({ label = "Детайли", open, kind = "expand", className }: { label?: string; open?: boolean; kind?: "expand" | "open"; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full bg-info-soft px-2.5 py-1 text-xs font-semibold text-info-ink transition-colors group-hover:bg-violet group-hover:text-on-violet",
        className,
      )}
    >
      {kind === "expand" ? (open ? "Скрий" : label) : label}
      <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        className={cn("transition-transform duration-200", kind === "expand" && open && "rotate-180", kind === "open" && "group-hover:translate-x-0.5")}
      >
        {kind === "expand" ? <path d="M6 9l6 6 6-6" /> : <path d="M9 6l6 6-6 6" />}
      </svg>
    </span>
  );
}

export function LockIcon({ size = 13, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

/** Неактивен/липсващ ресурс: пунктиран контур + катинар (не прилича на бутон). */
export function UnavailablePill({ children = "Няма файл", title }: { children?: React.ReactNode; title?: string }) {
  return (
    <span className="pill-unavailable shrink-0" title={title}>
      <LockIcon />
      {children}
      <span className="sr-only"> (недостъпно)</span>
    </span>
  );
}
