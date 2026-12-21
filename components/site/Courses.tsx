"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Illustration } from "@/components/ui/Illustration";
import { COURSES } from "@/data/courses";
import { cn, formatMoney } from "@/lib/format";
import type { Course, CourseFormat, Grade, Subject } from "@/types";
import { openNotify, Section, startEnrollment } from "./Section";

const GRADES: Grade[] = [2, 3, 4, 6, 7];
type SubjectFilter = "всички" | Subject;
type FormatFilter = "всички" | CourseFormat;

function Chip({ active, onClick, children, label }: { active: boolean; onClick: () => void; children: React.ReactNode; label?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "min-h-10 rounded-full px-4 text-sm font-semibold transition-colors",
        active ? "bg-violet text-white shadow-soft" : "bg-white text-ink ring-1 ring-ink/10 hover:ring-violet/40 hover:text-violet",
      )}
    >
      {children}
    </button>
  );
}

function priceLine(c: Course) {
  if (c.price == null) return "График и такса — до 30 септември";
  if (c.priceByGrade) {
    const parts = Object.entries(c.priceByGrade).map(([g, p]) => `${g} кл. ${formatMoney(p ?? null)}`);
    return `${parts.join(" · ")} / месец`;
  }
  return `${formatMoney(c.price)} / ${c.priceUnit}`;
}

function CourseCard({ c }: { c: Course }) {
  const [open, setOpen] = useState(false);
  const confirmed = c.status === "потвърден";
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.3 }}
      className="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-soft ring-1 ring-ink/5 transition-shadow hover:shadow-lift"
    >
      <div className={cn("relative flex h-44 items-center justify-center overflow-hidden", c.season === "лято" ? "bg-lime-soft" : c.subject === "Български език" ? "bg-mint-soft" : "bg-lilac")}>
        <Illustration name={c.illustration} className="h-36 w-auto transition-transform duration-500 group-hover:scale-105 group-hover:-rotate-2" />
        <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
          <Badge tone={c.subject === "Математика" ? "violet" : "mint"}>{c.subject}</Badge>
          {c.season === "лято" && <Badge tone="lime">Лято</Badge>}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-6">
        <div className="flex flex-wrap gap-1.5">
          {c.grades.map((g) => (
            <span key={g} className="num rounded-md bg-paper px-2 py-0.5 text-xs font-bold text-muted ring-1 ring-ink/5">
              {g} клас
            </span>
          ))}
          <span className="rounded-md bg-paper px-2 py-0.5 text-xs font-bold text-muted ring-1 ring-ink/5">{c.format}</span>
        </div>
        <h3 className="text-lg font-bold leading-snug text-ink">{c.title}</h3>
        <p className="text-[15px] leading-relaxed text-muted">{c.summary}</p>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="space-y-3 border-t border-line pt-3 text-sm">
                {c.period && (
                  <p>
                    <span className="font-semibold">Период: </span>
                    {c.period}
                  </p>
                )}
                {c.groups.some((g) => g.sessions.length) && (
                  <ul className="space-y-2">
                    {c.groups.map((g) => (
                      <li key={g.code} className="rounded-xl bg-paper p-3 ring-1 ring-ink/5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold">{g.label}</span>
                          <span className="num rounded-md bg-lavender-soft px-2 py-0.5 text-xs font-bold text-violet">{g.code}</span>
                        </div>
                        <p className="mt-1 text-muted">
                          {g.sessions.map((s) => `${s.day} ${s.from}–${s.to}`).join(" · ")}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
                <ul className="list-disc space-y-1 pl-5 text-muted">
                  {c.notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                  <li>Записване: {c.registrationWindow}</li>
                </ul>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-auto flex flex-col gap-3 pt-2">
          <div className="flex items-center justify-between gap-2">
            <p className="num text-[15px] font-bold text-ink">{priceLine(c)}</p>
            {!confirmed && <Badge tone="amber">Очаква потвърждение</Badge>}
          </div>
          <div className="flex flex-wrap gap-2">
            {confirmed ? (
              <Button onClick={() => startEnrollment(c.groups[0]?.code ?? "")} size="sm">
                Запиши се · <span className="num">{c.groups[0]?.code}</span>
              </Button>
            ) : (
              <Button onClick={() => openNotify(`course:${c.id}`)} size="sm" variant="lime">
                Уведоми ме при старт
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
              {open ? "По-малко" : "Подробности"}
            </Button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export function Courses() {
  const reduce = useReducedMotion();
  const [subject, setSubject] = useState<SubjectFilter>("всички");
  const [grade, setGrade] = useState<Grade | null>(null);
  const [format, setFormat] = useState<FormatFilter>("всички");
  const [summer, setSummer] = useState(false);

  // Връзка /kursove#leto (от футъра и началната страница) включва филтъра „Летни курсове“.
  useEffect(() => {
    const sync = () => window.location.hash === "#leto" && setSummer(true);
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const list = useMemo(
    () =>
      COURSES.filter(
        (c) =>
          (subject === "всички" || c.subject === subject) &&
          (grade == null || c.grades.includes(grade)) &&
          (format === "всички" || c.format === format) &&
          (!summer || c.season === "лято"),
      ),
    [subject, grade, format, summer],
  );

  const reset = () => {
    setSubject("всички");
    setGrade(null);
    setFormat("всички");
    setSummer(false);
  };

  return (
    <Section level={1}
      id="kursove"
      title="Активни курсове"
      lead="Математика и български език — от подготовка за състезания във 2 клас до НВО в 7 клас. Изберете клас и формат."
    >
      <div className="mb-8 flex flex-col gap-4 rounded-3xl bg-white p-4 shadow-soft ring-1 ring-ink/5 sm:p-5" role="group" aria-label="Филтри на курсовете">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 w-full text-sm font-semibold text-muted sm:w-20">Предмет</span>
          {(["всички", "Математика", "Български език"] as SubjectFilter[]).map((s) => (
            <Chip key={s} active={subject === s} onClick={() => setSubject(s)}>
              {s === "всички" ? "Всички" : s}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 w-full text-sm font-semibold text-muted sm:w-20">Клас</span>
          <Chip active={grade == null} onClick={() => setGrade(null)}>
            Всички
          </Chip>
          {GRADES.map((g) => (
            <Chip key={g} active={grade === g} onClick={() => setGrade(grade === g ? null : g)} label={`${g} клас`}>
              <span className="num">{g}</span> клас
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 w-full text-sm font-semibold text-muted sm:w-20">Формат</span>
          {(["всички", "група", "индивидуално"] as FormatFilter[]).map((f) => (
            <Chip key={f} active={format === f} onClick={() => setFormat(f)}>
              {f === "всички" ? "Всички" : f === "група" ? "Групови" : "Индивидуални"}
            </Chip>
          ))}
          <span className="mx-1 hidden h-6 w-px bg-ink/10 sm:block" aria-hidden />
          <Chip active={summer} onClick={() => setSummer((v) => !v)}>
            Летни курсове
          </Chip>
        </div>
      </div>

      <p className="mb-4 text-sm text-muted" aria-live="polite">
        {list.length === 1 ? "1 курс" : `${list.length} курса`} отговарят на филтрите
      </p>

      <LayoutGroup>
        <motion.div layout={!reduce} className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {list.map((c) => (
              <CourseCard key={c.id} c={c} />
            ))}
          </AnimatePresence>
        </motion.div>
      </LayoutGroup>

      {list.length === 0 && (
        <div className="rounded-3xl bg-white p-10 text-center shadow-soft">
          <p className="font-semibold">Няма курс с тази комбинация.</p>
          <Button variant="ghost" className="mt-3" onClick={reset}>
            Изчисти филтрите
          </Button>
        </div>
      )}
    </Section>
  );
}
