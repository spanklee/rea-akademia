"use client";

import { UnavailablePill } from "@/components/ui/Affordance";
import { Badge } from "@/components/ui/Badge";
import { ACADEMY } from "@/data/academy";
import { cn, formatBytes } from "@/lib/format";
import { MATERIAL_KIND } from "@/lib/lessons";
import { asset } from "@/lib/paths";
import { useAssetAvailable } from "@/lib/useAssetAvailable";
import type { Lesson, LessonMaterial, MaterialKind } from "@/types";

// Таб „Материали и записки“: кратки записки от урока + файловете, подредени по тип.
// Ако файлът още не е качен, бутонът е неактивен и има спокойно пояснение (без счупен линк).

const ICON: Record<MaterialKind, React.ReactNode> = {
  board: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="3" y="4" width="18" height="12" rx="1.5" />
      <path d="M7 20l2-4M17 20l-2-4M7 9h5M7 12h8" />
    </svg>
  ),
  worksheet: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4M9 12h6M9 15h6M9 18h4" />
    </svg>
  ),
  homework: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M4 19.5V5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z" />
      <path d="M9 8l2 2 4-4" />
    </svg>
  ),
};

function MaterialRow({ m }: { m: LessonMaterial }) {
  const url = asset(m.file);
  const state = useAssetAvailable(url);
  return (
    <li className="flex items-center gap-4 rounded-2xl bg-card p-4 ring-1 ring-ink/8">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-lavender-soft text-violet-deep">{ICON[m.kind]}</span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink">{m.title}</p>
        <p className="text-sm leading-snug text-ink-3">{m.description}</p>
        <p className="num mt-0.5 text-xs text-ink-3">
          {m.format} · {formatBytes(m.sizeBytes)}
          {state === "missing" && " · ще бъде качен скоро"}
        </p>
      </div>
      {state === "ok" ? (
        <a href={url} target="_blank" rel="noopener" className="inline-flex min-h-10 shrink-0 items-center rounded-full bg-card px-4 text-sm font-semibold text-violet-deep shadow-raised ring-1 ring-violet/30 transition-shadow hover:bg-lilac hover:shadow-raised-hover focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)">
          Отвори
        </a>
      ) : (
        state === "checking" ? (
          <span className="inline-flex min-h-10 shrink-0 items-center px-4 text-sm text-ink-3" aria-busy="true">
            Проверка…
          </span>
        ) : (
          <UnavailablePill title={`Файлът още не е качен. Въпроси: ${ACADEMY.email}`} />
        )
      )}
    </li>
  );
}

export function MaterialsPanel({ lesson }: { lesson: Lesson }) {
  const kinds = (Object.keys(MATERIAL_KIND) as MaterialKind[]).sort((a, b) => MATERIAL_KIND[a].order - MATERIAL_KIND[b].order);
  return (
    <div className="grid gap-6 lg:grid-cols-[.85fr_1.15fr]">
      <section aria-labelledby={`notes-${lesson.id}`} className="paper rounded-[var(--radius-card)] p-5">
        <h3 id={`notes-${lesson.id}`} className="font-bold text-ink">
          Записки от урока
        </h3>
        <ol className="mt-3 space-y-2.5">
          {lesson.notes.map((n, i) => (
            <li key={n} className="flex gap-3 text-[15px] leading-relaxed text-ink">
              <span className="num mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-violet text-xs font-bold text-on-violet">{i + 1}</span>
              {n}
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-ink-3">{lesson.summary}</p>
      </section>

      <div className="space-y-5">
        {kinds.map((k) => {
          const items = lesson.materials.filter((m) => m.kind === k);
          if (!items.length) return null;
          return (
            <section key={k} aria-label={MATERIAL_KIND[k].label}>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-ink-3">{MATERIAL_KIND[k].label}</h3>
                <Badge tone="gray">{items.length}</Badge>
              </div>
              <ul className={cn("space-y-2")}>
                {items.map((m) => (
                  <MaterialRow key={m.id} m={m} />
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
