"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Illustration } from "@/components/ui/Illustration";
import { Reveal } from "@/components/ui/Reveal";
import { ANNOTATED_TASK, PROCESS_STEPS, TEAM } from "@/data/methodology";
import { cn } from "@/lib/format";

// „Методика, стандарти и доверие“ — между Hero и HomeHighlights на началната страница.
// Цел: за секунди да покаже на родителите как протича обучението и как реално се проверява работа.

const CRIT_TONE = (p: number, max: number) => (p === max ? "ok" : p === 0 ? "danger" : "amber") as "ok" | "danger" | "amber";

export function MethodologySection() {
  const [active, setActive] = useState<string>(ANNOTATED_TASK.criteria[0]!.id);
  const total = ANNOTATED_TASK.criteria.reduce((s, c) => s + c.points, 0);
  const max = ANNOTATED_TASK.criteria.reduce((s, c) => s + c.max, 0);

  return (
    <section aria-labelledby="metodika-title" className="relative overflow-hidden bg-card py-16 sm:py-24">
      <div aria-hidden className="bg-grid pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,transparent,black_20%,black_80%,transparent)]" />
      <div className="relative mx-auto max-w-[1240px] px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-violet-deep">Методика, стандарти и доверие</p>
          <h2 id="metodika-title" className="mt-2 text-h2 font-bold text-ink">
            Знаете какво се случва с детето ви — всяка седмица
          </h2>
          <p className="mt-3 text-lead text-ink-3">
            Ясен процес, писмена проверка по критерии и проследим напредък. Ето как изглежда това на практика.
          </p>
        </div>

        {/* 1. Как протича обучението */}
        <ol className="relative mt-10 grid gap-4 md:grid-cols-4" aria-label="Как протича обучението">
          <div aria-hidden className="absolute left-0 right-0 top-[27px] hidden h-0.5 bg-[linear-gradient(90deg,var(--color-violet),var(--color-lime))] opacity-40 md:block" />
          {PROCESS_STEPS.map((s, i) => (
            <Reveal as="li" key={s.title} delay={i * 0.08} className="relative">
              <div className="flex items-center gap-3 md:block">
                <span className="num relative z-10 grid size-14 shrink-0 place-items-center rounded-2xl bg-violet text-xl font-bold text-on-violet shadow-lift">{i + 1}</span>
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-3 md:mt-4">{s.when}</p>
              </div>
              <h3 className="mt-3 text-lg font-bold leading-snug text-ink">{s.title}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-ink-3">{s.text}</p>
            </Reveal>
          ))}
        </ol>

        {/* 2. Примерна анотирана задача */}
        <div className="mt-16 grid items-start gap-8 lg:grid-cols-[1.25fr_.75fr]">
          <Reveal className="paper relative overflow-hidden rounded-[var(--radius-panel)] p-6 sm:p-8">
            <div aria-hidden className="bg-grid-fine pointer-events-none absolute inset-0 opacity-70" />
            <div className="relative">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge tone="gray">{ANNOTATED_TASK.grade}</Badge>
                <span className="num rounded-lg bg-overdue-soft px-2.5 py-1 text-sm font-bold text-overdue-ink">
                  {total} / {max} т.
                </span>
              </div>
              <p className="mt-4 text-sm font-semibold text-ink-3">Условие</p>
              <p className="mt-1 text-[17px] leading-relaxed text-ink">{ANNOTATED_TASK.prompt}</p>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-sm font-semibold text-ink-3">Решение на ученика</p>
                  <div className="relative mt-2 rounded-2xl border-l-4 border-overdue-ink bg-paper p-4">
                    {ANNOTATED_TASK.student.map((l) => (
                      <p key={l} className="num font-serif text-2xl italic text-ink">
                        {l}
                        <span className="ml-1 inline-block -rotate-6 font-sans text-base not-italic text-overdue" aria-label="грешка">
                          ✗
                        </span>
                      </p>
                    ))}
                    {/* Пръстени-маркери към критериите */}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {ANNOTATED_TASK.criteria.map((c, i) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setActive(c.id)}
                          aria-pressed={active === c.id}
                          className={cn(
                            "num grid size-7 place-items-center rounded-full text-xs font-bold ring-2 transition-transform",
                            active === c.id ? "scale-110 bg-violet text-on-violet ring-violet" : "bg-card text-violet-deep ring-violet/40 hover:scale-105",
                          )}
                          aria-label={`Коментар ${i + 1}: ${c.label}`}
                        >
                          {i + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink-3">Как трябва да изглежда</p>
                  <div className="mt-2 rounded-2xl border-l-4 border-ok bg-mint-soft p-4">
                    {ANNOTATED_TASK.corrected.map((l) => (
                      <p key={l} className="num font-serif text-lg italic text-ink">
                        {l}
                      </p>
                    ))}
                    {/* Схема на движението — „чертеж“ */}
                    <svg viewBox="0 0 240 46" className="mt-3 w-full" role="img" aria-label="Схема: отсечка от A до B, 180 km за 2,5 h">
                      <line x1="12" y1="22" x2="228" y2="22" stroke="currentColor" className="text-ink-3" strokeWidth="2" />
                      <circle cx="12" cy="22" r="4" className="fill-violet" />
                      <circle cx="228" cy="22" r="4" className="fill-violet" />
                      <path d="M200 16 L212 22 L200 28" fill="none" stroke="currentColor" className="text-violet" strokeWidth="2" />
                      <text x="12" y="42" fontSize="11" className="fill-ink-3">A</text>
                      <text x="222" y="42" fontSize="11" className="fill-ink-3">B</text>
                      <text x="120" y="14" fontSize="11" textAnchor="middle" className="fill-ink num">s = 180 km · t = 2,5 h</text>
                    </svg>
                  </div>
                </div>
              </div>
              <p className="mt-5 rounded-2xl bg-lime-soft p-4 text-[15px] font-semibold text-ink">{ANNOTATED_TASK.recommendation}</p>
            </div>
          </Reveal>

          <div className="space-y-3" aria-label="Коментари по критерии">
            <p className="text-sm font-semibold text-ink-3">Коментар на преподавателя по критерии</p>
            {ANNOTATED_TASK.criteria.map((c, i) => {
              const on = active === c.id;
              return (
                <Reveal key={c.id} delay={i * 0.07}>
                  <button
                    type="button"
                    onClick={() => setActive(c.id)}
                    aria-expanded={on}
                    className={cn(
                      "w-full rounded-2xl p-4 text-left ring-1 transition-[box-shadow,background-color]",
                      on ? "bg-card shadow-lift ring-violet/40" : "bg-paper ring-ink/8 hover:bg-card hover:shadow-soft",
                    )}
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2 font-bold text-ink">
                        <span className="num grid size-6 place-items-center rounded-full bg-violet text-xs text-on-violet">{i + 1}</span>
                        {c.label}
                      </span>
                      <Badge tone={CRIT_TONE(c.points, c.max)}>
                        <span className="num">
                          {c.points}/{c.max}
                        </span>
                      </Badge>
                    </span>
                    <motion.span initial={false} animate={{ height: on ? "auto" : 0, opacity: on ? 1 : 0 }} className="block overflow-hidden">
                      <span className="mt-2 block text-[15px] leading-relaxed text-ink-3">{c.note}</span>
                    </motion.span>
                  </button>
                </Reveal>
              );
            })}
            <p className="pt-1 text-sm text-ink-3">Същите критерии се ползват на НВО и на математическите състезания.</p>
          </div>
        </div>

        {/* 3. Екип и стандарти */}
        <div className="mt-16 grid gap-6 lg:grid-cols-[.9fr_1.1fr]">
          <Reveal className="flex flex-col justify-between rounded-[var(--radius-panel)] bg-lavender-soft p-6 ring-1 ring-violet/15 sm:p-8">
            <div>
              <h3 className="text-xl font-bold text-ink">Кой стои зад „Рея“</h3>
              <p className="mt-3 text-[17px] leading-relaxed text-ink">{TEAM.intro}</p>
            </div>
            <Illustration name="angle" className="mt-6 h-24 w-auto self-end" />
          </Reveal>
          <ul className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
            {TEAM.standards.map((s, i) => (
              <Reveal as="li" key={s.title} delay={i * 0.06} className="rounded-2xl bg-paper p-5 ring-1 ring-ink/8">
                <h3 className="font-bold text-ink">{s.title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-ink-3">{s.text}</p>
              </Reveal>
            ))}
            {!TEAM.confirmed && <li className="text-xs text-ink-3">{TEAM.note}</li>}
          </ul>
        </div>
      </div>
    </section>
  );
}
