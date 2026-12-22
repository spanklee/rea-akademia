"use client";

import { Badge } from "@/components/ui/Badge";
import { openNotify } from "@/components/site/Section";

// Дискретна карта „Асистент „Рея“ — Скоро“ в каталога. Само интерфейс: няма AI API и backend.
const EXAMPLES = ["Кой курс е за 6 клас?", "Колко струва пакет от 3 пробни изпита?", "Как се записвам с карта?"];

export function AssistantTeaser() {
  return (
    <aside aria-label="Асистент „Рея“ — скоро" className="mb-8 flex flex-col gap-4 rounded-3xl bg-lavender-soft p-5 ring-1 ring-violet/15 sm:flex-row sm:items-center">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-card text-violet-deep shadow-soft" aria-hidden>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 5h16v11H9l-5 4z" />
          <path d="M8.5 10h.01M12 10h.01M15.5 10h.01" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 font-bold text-ink">
          Асистент „Рея“ <Badge tone="amber">Скоро</Badge>
        </p>
        <p className="mt-0.5 text-[15px] text-ink-3">Бърза ориентация по курсове, цени и записване — с отговори от официалните данни на академията.</p>
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Примерни въпроси">
          {EXAMPLES.map((q) => (
            <li key={q} className="chip rounded-full px-3 py-1 text-xs text-ink-3 shadow-flat">
              „{q}“
            </li>
          ))}
        </ul>
      </div>
      <button
        type="button"
        onClick={() => openNotify("ai-asistent")}
        className="group inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-violet px-5 text-sm font-semibold text-on-violet shadow-raised transition-[transform,box-shadow,background-color] duration-200 hover:-translate-y-0.5 hover:bg-violet-press hover:shadow-raised-hover focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-(--focus-ring) active:translate-y-0 motion-reduce:hover:translate-y-0"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden className="transition-transform group-hover:-rotate-12 motion-reduce:group-hover:rotate-0">
          <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
          <path d="M10 20a2 2 0 0 0 4 0" />
        </svg>
        Уведоми ме
      </button>
    </aside>
  );
}
