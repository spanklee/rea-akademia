"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Illustration } from "@/components/ui/Illustration";
import { EXAM_FORMATS, EXAM_RULES, MOCK_EXAMS } from "@/data/exams";
import { cn } from "@/lib/format";
import { Section, startEnrollment } from "./Section";

const SEASON = ["ноември", "декември", "януари", "февруари", "март", "април", "май"];

export function MockExams() {
  const [grade, setGrade] = useState<4 | 7>(4);
  const exams = MOCK_EXAMS.filter((e) => e.grade === grade);
  const fmt = EXAM_FORMATS.find((f) => f.grade === grade)!;
  const totalMin = fmt.modules.reduce((s, m) => s + m.minutes, 0);

  return (
    <Section level={1}
      id="probni-izpiti"
      tone="white"
      title="Пробни изпити за 4 и 7 клас"
      lead="Присъствени изпити върху взетия до момента материал — по формата на математическите състезания за 4 клас и на НВО за 7 клас. Проверката е по критериите на МОН."
      aside={<Illustration name="pencil-ellipse" className="hidden h-36 w-auto md:block" />}
    >
      <div role="tablist" aria-label="Клас" className="mb-8 inline-flex rounded-full bg-lilac p-1">
        {([4, 7] as const).map((g) => (
          <button
            key={g}
            role="tab"
            aria-selected={grade === g}
            onClick={() => setGrade(g)}
            className={cn(
              "relative min-h-11 rounded-full px-6 text-[15px] font-semibold transition-colors",
              grade === g ? "text-on-violet" : "text-violet hover:text-violet-deep",
            )}
          >
            {grade === g && <motion.span layoutId="exam-tab" className="absolute inset-0 -z-0 rounded-full bg-violet shadow-soft" />}
            <span className="relative">{g} клас</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={grade}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.25 }}
          className="grid gap-8 lg:grid-cols-[1.25fr_1fr]"
        >
          {/* График по месеци */}
          <div>
            <h3 className="mb-4 text-lg font-bold">График през учебната година</h3>
            <ol className="grid grid-cols-7 gap-1.5" aria-label="Месеци с пробни изпити">
              {SEASON.map((m) => {
                const hit = exams.filter((e) => e.month === m);
                return (
                  <li key={m} className={cn("flex min-h-24 flex-col justify-between rounded-2xl p-2 text-center", hit.length ? "bg-violet text-on-violet shadow-soft" : "bg-paper text-muted ring-1 ring-ink/5")}>
                    <span className="text-xs font-semibold capitalize">{m.slice(0, 3)}</span>
                    {hit.map((e) => (
                      <span key={e.code} className="num block break-all text-[11px] font-bold leading-tight sm:text-xs">
                        {e.code}
                      </span>
                    ))}
                  </li>
                );
              })}
            </ol>
            <ul className="mt-6 divide-y divide-line overflow-hidden rounded-3xl bg-paper ring-1 ring-ink/5">
              {exams.map((e) => (
                <li key={e.code} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="num text-sm font-bold text-violet">{e.code}</p>
                    <p className="text-[15px]">{e.title}</p>
                    <p className="text-sm text-muted">
                      <span className="capitalize">{e.month}</span> · {e.durationLabel}
                    </p>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => startEnrollment(e.code, 1)}>
                    Запиши се
                  </Button>
                </li>
              ))}
            </ul>
          </div>

          {/* Формат */}
          <div className="rounded-3xl bg-lilac p-6 ring-1 ring-violet/10">
            <h3 className="text-lg font-bold">Формат на изпита</h3>
            <p className="mt-1 text-sm text-muted">
              Общо <span className="num font-semibold text-ink">{totalMin}</span> минути
              {fmt.grade === 4 && (
                <>
                  {" "}· максимум <span className="num font-semibold text-ink">{fmt.maxPoints}</span> точки
                </>
              )}
            </p>
            <div className="mt-5 flex h-4 overflow-hidden rounded-full bg-card" aria-hidden>
              {fmt.modules.map((m, i) => (
                <div key={m.name} style={{ width: `${(m.minutes / totalMin) * 100}%` }} className={i === 0 ? "bg-violet" : "bg-lime"} />
              ))}
            </div>
            <div className="mt-5 space-y-4">
              {fmt.modules.map((m, i) => (
                <div key={m.name} className="rounded-2xl bg-card p-4 shadow-soft">
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex items-center gap-2 font-bold">
                      <span className={cn("size-3 rounded-full", i === 0 ? "bg-violet" : "bg-lime")} aria-hidden />
                      {m.name}
                    </p>
                    <p className="num text-sm font-semibold text-muted">
                      {m.minutes} мин{m.points ? ` · ${m.points} т.` : ""}
                    </p>
                  </div>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
                    {m.description.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <ul className="mt-5 space-y-1.5 text-sm text-ink">
              {[...fmt.rules, ...EXAM_RULES].map((r) => (
                <li key={r} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-violet" aria-hidden />
                  {r}
                </li>
              ))}
            </ul>
          </div>
        </motion.div>
      </AnimatePresence>
    </Section>
  );
}
