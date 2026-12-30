"use client";

import { useId } from "react";
import { cn } from "@/lib/format";

/** Бързо търсене: иконка, бутон „изчисти“, Esc изчиства. */
export function SearchField({ value, onChange, placeholder, label, className }: { value: string; onChange: (v: string) => void; placeholder: string; label: string; className?: string }) {
  const id = useId();
  return (
    <div className={cn("relative", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden>
        <circle cx="11" cy="11" r="6.5" />
        <path d="M16 16l4.5 4.5" />
      </svg>
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) {
            e.preventDefault();
            onChange("");
          }
        }}
        placeholder={placeholder}
        autoComplete="off"
        className="min-h-10 w-full rounded-full bg-card pl-10 pr-10 text-sm text-ink ring-1 ring-ink/12 placeholder:text-ink-3 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring) [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Изчисти търсенето" className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-ink-3 hover:bg-lilac hover:text-ink">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      )}
    </div>
  );
}

/** Нормализирано търсене: без значение главни/малки букви и кавички. */
export function matches(q: string, ...fields: (string | undefined)[]): boolean {
  const n = q.trim().toLocaleLowerCase("bg").replace(/[„“"]/g, "");
  if (!n) return true;
  const hay = fields.filter(Boolean).join(" ").toLocaleLowerCase("bg").replace(/[„“"]/g, "");
  return n.split(/\s+/).every((w) => hay.includes(w));
}
