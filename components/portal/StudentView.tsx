"use client";

import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ACADEMY } from "@/data/academy";
import { cn, formatDate } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { AttendanceMark, Session } from "@/types";
import { PortalCard } from "./PortalCard";
import { GoalPath } from "./GoalPath";
import { PracticeTask } from "./PracticeTask";
import { SocraticCard } from "@/components/ai/SocraticCard";
import { ErrorLedger } from "./ErrorLedger";
import { FamilyBriefing } from "./FamilyBriefing";
import { assignmentsForStudent } from "@/lib/assignments";
import { portalToday } from "@/lib/demoClock";
import type { ErrorTag } from "@/types";
import { LessonArchive } from "@/components/lessons/LessonArchive";
import { TabPills } from "@/components/ui/TabPills";
import { courseIdsForStudent, groupCodesForStudent } from "@/lib/lessons";

import { NextTimePanel, useOpenAssignmentsCount } from "@/components/assignments/NextTimePanel";

type View = "overview" | "next" | "lessons" | "journal";
import { TrendChart } from "./TrendChart";

const DAYS: Session["day"][] = ["Понеделник", "Вторник", "Сряда", "Четвъртък", "Петък", "Събота", "Неделя"];

export const MARK_TONE: Record<AttendanceMark, string> = {
  присъства: "bg-mint text-mint-chip-ink",
  закъснява: "bg-soon-soft text-soon-ink",
  извинен: "bg-lilac text-violet-deep",
  отсъства: "bg-overdue-soft text-danger",
};

function gradeTone(v: number) {
  return v >= 5.5 ? "bg-ok text-white" : v >= 4.5 ? "bg-mint text-mint-chip-ink" : v >= 3.5 ? "bg-lime-chip text-lime-chip-ink" : "bg-overdue-soft text-danger";
}

export function StudentView({ studentId, asParent, viewer }: { studentId: string; asParent?: boolean; viewer: string }) {
  const { state, user } = useStore();
  const p = state.portal;
  const [practice, setPractice] = useState<{ topic: string; tag: ErrorTag } | null>(null);
  const myAssignments = useMemo(() => {
    const r = assignmentsForStudent(state.assignments, user, studentId, p);
    return [...r.open, ...r.done];
  }, [state.assignments, user, studentId, p]);
  const student = p.students.find((s) => s.id === studentId);
  const groups = p.groups.filter((g) => g.studentIds.includes(studentId));
  const [view, setView] = useState<View>("overview");
  const openCount = useOpenAssignmentsCount(studentId);
  const courseIds = useMemo(() => courseIdsForStudent(p, studentId), [p, studentId]);
  const groupCodes = useMemo(() => groupCodesForStudent(p, studentId), [p, studentId]);
  const [gradeFilter, setGradeFilter] = useState<"всички" | "текуща" | "контролна" | "домашна">("всички");

  const grades = useMemo(() => p.grades.filter((g) => g.studentId === studentId).sort((a, b) => b.date.localeCompare(a.date)), [p.grades, studentId]);
  const att = useMemo(() => p.attendance.filter((a) => a.studentId === studentId).sort((a, b) => b.date.localeCompare(a.date)), [p.attendance, studentId]);
  const exams = p.examResults.filter((e) => e.studentId === studentId).sort((a, b) => a.date.localeCompare(b.date));
  const notes = p.notes.filter((n) => n.studentId === studentId).sort((a, b) => b.date.localeCompare(a.date));

  const gradeTrend = useMemo(
    () => [...grades].reverse().map((g) => ({ date: g.date, value: g.value, label: g.topic })),
    [grades],
  );
  const examTrend = exams.map((e) => ({ date: e.date, value: Math.round((e.points / e.maxPoints) * 100), label: e.examCode }));

  if (!student) return <p>Няма данни за ученика.</p>;

  const avg = grades.length ? grades.reduce((s, g) => s + g.value, 0) / grades.length : null;
  const present = att.filter((a) => a.mark === "присъства" || a.mark === "закъснява").length;
  const attPct = att.length ? Math.round((present / att.length) * 100) : null;
  const lastExam = exams[exams.length - 1];
  const prevExam = exams[exams.length - 2];
  const shownGrades = gradeFilter === "всички" ? grades : grades.filter((g) => g.kind === gradeFilter);
  const counts = (["присъства", "закъснява", "извинен", "отсъства"] as AttendanceMark[]).map((m) => ({ m, n: att.filter((a) => a.mark === m).length }));

  return (
    <div className="space-y-6">
      {/* Видимо само при печат */}
      <div className="print-only mb-2 border-b border-ink/20 pb-3">
        <p className="text-lg font-bold">{ACADEMY.fullName} — справка от „Дневник“</p>
        <p className="text-sm">
          Дата: {formatDate(portalToday())} · {ACADEMY.address.city}, {ACADEMY.address.district} · {ACADEMY.email}
        </p>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-muted">{asParent ? `Родител: ${viewer} · профил на детето` : "Моят профил"}</p>
          <h1 className="text-[clamp(1.8rem,3vw,2.4rem)] font-bold leading-tight">{student.name}</h1>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge tone="violet">{student.grade} клас</Badge>
            {groups.map((g) => (
              <Badge key={g.id} tone="gray">
                {g.name} · {g.courseCode}
              </Badge>
            ))}
            {asParent && <Badge tone="amber">Само за четене</Badge>}
          </div>
        </div>
        <Button
          variant="secondary"
          className="no-print"
          onClick={() => {
            try {
              window.print();
            } catch {
              /* печатът е блокиран в тази среда */
            }
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2" />
            <rect x="6" y="14" width="12" height="7" rx="1" />
          </svg>
          Печат на справка
        </Button>
      </div>

      {asParent && <FamilyBriefing childName={student.name} grades={grades} attendance={att} assignments={myAssignments} groups={groups} />}

      {/* Ключови показатели */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { k: avg ? avg.toFixed(2) : "—", l: "Среден успех", sub: `${grades.length} оценки` },
          { k: attPct != null ? `${attPct}%` : "—", l: "Присъствие", sub: `${present} от ${att.length} занятия` },
          {
            k: lastExam ? `${lastExam.points}/${lastExam.maxPoints}` : "—",
            l: "Последен изпит",
            sub: lastExam ? `${lastExam.examCode}${prevExam ? ` · ${lastExam.points - prevExam.points >= 0 ? "+" : ""}${lastExam.points - prevExam.points} т.` : ""}` : "Няма резултати",
          },
          { k: String(notes.length), l: "Напътствия", sub: notes[0] ? `последно ${formatDate(notes[0].date)}` : "—" },
        ].map((x, i) => (
          <div key={x.l} className={cn("rounded-3xl p-5 shadow-soft", i === 0 ? "bg-violet text-on-violet" : "bg-card ring-1 ring-ink/5")}>
            <p className={cn("text-sm font-semibold", i === 0 ? "text-on-violet-muted" : "text-muted")}>{x.l}</p>
            <p className="num mt-1 text-4xl font-bold">{x.k}</p>
            <p className={cn("mt-1 text-sm", i === 0 ? "text-on-violet-muted" : "text-muted")}>{x.sub}</p>
          </div>
        ))}
      </div>

      <TabPills
        className="no-print"
        label="Раздели на профила"
        value={view}
        onChange={setView}
        items={[
          { id: "overview" as View, label: "Обзор" },
          {
            id: "next" as View,
            label: (
              <>
                За следващия път
                {openCount > 0 && <span className="num ml-1.5 rounded-full bg-violet px-1.5 text-xs text-on-violet">{openCount}</span>}
              </>
            ),
          },
          { id: "lessons" as View, label: "Уроци" },
          { id: "journal" as View, label: "Оценки и присъствия" },
        ]}
      />

      <div className={cn(view !== "next" && "hidden print:block")} role="tabpanel" aria-label="За следващия път">
        <NextTimePanel studentId={studentId} readOnly={asParent} />
      </div>

      {/* Всички панели се рендерират; неактивните са скрити на екрана, но се печатат (без „Уроци“). */}
      <div className={cn("space-y-6", view !== "overview" && "hidden print:block")} role="tabpanel" aria-label="Обзор">
        <GoalPath student={student} grades={grades} notes={notes} groups={groups} />

        <PortalCard title="Развитие" className="print-avoid-break">
          <div className="grid gap-8 lg:grid-cols-2">
            <TrendChart points={gradeTrend} min={2} max={6} ticks={[2, 3, 4, 5, 6]} title="Оценки (хронологично)" />
            <TrendChart
              points={examTrend}
              min={0}
              max={100}
              ticks={[0, 25, 50, 75, 100]}
              unit="%"
              color="#6f8f1f"
              title="Пробни изпити и тестове (% от максимума)"
            />
          </div>
        </PortalCard>

        <div className="grid gap-6 xl:grid-cols-[1.15fr_.85fr]">
          {!asParent ? (
            <div id="practice" className="scroll-mt-24">
              <PracticeTask key={practice ? `${practice.tag}-${practice.topic}` : "all"} grade={student.grade} focus={practice} onClearFocus={() => setPractice(null)} />
            </div>
          ) : null}
          <ErrorLedger
            assignments={myAssignments}
            readOnly={asParent}
            onPractice={(topic, tag) => {
              setPractice({ topic, tag });
              requestAnimationFrame(() => document.getElementById("practice")?.scrollIntoView({ behavior: "smooth", block: "start" }));
            }}
          />
        </div>
        {!asParent && <SocraticCard />}
      </div>

      <div className={cn("no-print", view !== "lessons" && "hidden")} role="tabpanel" aria-label="Уроци">
        {view === "lessons" && <LessonArchive courseIds={courseIds} groupCodes={groupCodes} />}
      </div>

      <div className={cn("space-y-6", view !== "journal" && "hidden print:block")} role="tabpanel" aria-label="Дневник">
        <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
          <PortalCard title="Седмичен график">
            <div className="grid grid-cols-7 gap-1.5">
              {DAYS.map((d) => {
                const items = groups.flatMap((g) => g.sessions.filter((s) => s.day === d).map((s) => ({ g, s })));
                return (
                  <div key={d} className={cn("flex min-h-28 flex-col gap-1.5 rounded-2xl p-2", items.length ? "bg-lilac" : "bg-paper")}>
                    <p className="text-center text-xs font-bold text-muted">{d.slice(0, 3)}</p>
                    {items.map(({ g, s }) => (
                      <div key={g.id + s.from} className="rounded-xl bg-card p-1.5 text-center shadow-soft">
                        <p className="num text-[11px] font-bold text-violet">
                          {s.from}–{s.to}
                        </p>
                        <p className="text-[10px] leading-tight text-muted">{g.subject}</p>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </PortalCard>

          <PortalCard title="Присъствия">
            <div className="flex h-4 overflow-hidden rounded-full bg-paper" aria-hidden>
              {counts.map(({ m, n }) => (
                <div key={m} style={{ width: `${att.length ? (n / att.length) * 100 : 0}%` }} className={MARK_TONE[m].split(" ")[0]} />
              ))}
            </div>
            <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
              {counts.map(({ m, n }) => (
                <li key={m} className="flex items-center gap-2">
                  <span className={cn("size-3 rounded-full", MARK_TONE[m].split(" ")[0])} aria-hidden />
                  <span className="capitalize">{m}</span>
                  <span className="num ml-auto font-bold">{n}</span>
                </li>
              ))}
            </ul>
            <ul className="mt-4 max-h-56 divide-y divide-line overflow-y-auto pr-1">
              {att.map((a) => (
                <li key={a.id} className="flex items-center justify-between py-2 text-sm">
                  <span className="num">{formatDate(a.date)}</span>
                  <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", MARK_TONE[a.mark])}>{a.mark}</span>
                </li>
              ))}
            </ul>
          </PortalCard>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
          <PortalCard
            title="Оценки"
            action={
              <div className="no-print flex flex-wrap gap-1">
                {(["всички", "текуща", "контролна", "домашна"] as const).map((k) => (
                  <button key={k} onClick={() => setGradeFilter(k)} aria-pressed={gradeFilter === k} className={cn("min-h-9 rounded-full px-3 text-xs font-semibold capitalize", gradeFilter === k ? "bg-violet text-on-violet" : "bg-paper text-muted hover:text-violet")}>
                    {k}
                  </button>
                ))}
              </div>
            }
          >
            {shownGrades.length === 0 ? (
              <p className="text-muted">Няма оценки от този вид.</p>
            ) : (
              <ul className="divide-y divide-line">
                {shownGrades.map((g) => (
                  <li key={g.id} className="flex items-center gap-4 py-3">
                    <span className={cn("num grid size-11 shrink-0 place-items-center rounded-2xl text-lg font-bold", gradeTone(g.value))}>{g.value}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{g.topic}</p>
                      <p className="text-sm text-muted">
                        <span className="capitalize">{g.kind}</span> · {g.teacher}
                      </p>
                    </div>
                    <span className="num shrink-0 text-sm text-muted">{formatDate(g.date)}</span>
                  </li>
                ))}
              </ul>
            )}
          </PortalCard>

          <PortalCard title="Пробни изпити и тестове">
            {exams.length === 0 ? (
              <p className="text-muted">Все още няма резултати. Следващият пробен изпит се обявява по имейл.</p>
            ) : (
              <ul className="space-y-4">
                {exams.map((e) => (
                  <li key={e.id} className="rounded-2xl bg-paper p-4 ring-1 ring-ink/5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold">{e.examCode}</p>
                      <p className="num text-sm text-muted">{formatDate(e.date)}</p>
                    </div>
                    <p className="num mt-1 text-2xl font-bold text-violet">
                      {e.points}
                      <span className="text-base font-semibold text-muted"> / {e.maxPoints} т.</span>
                    </p>
                    <div className="mt-3 space-y-2">
                      {e.breakdown.map((b) => (
                        <div key={b.label} className="flex items-center gap-3 text-sm">
                          <span className="w-16 shrink-0 text-muted">{b.label}</span>
                          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-card">
                            <motion.div data-print-bar="" style={{ "--final-w": `${(b.points / b.max) * 100}%` } as React.CSSProperties} initial={{ width: 0 }} animate={{ width: `${(b.points / b.max) * 100}%` }} transition={{ duration: 0.8 }} className="h-full rounded-full bg-violet" />
                          </div>
                          <span className="num w-14 text-right font-semibold">
                            {b.points}/{b.max}
                          </span>
                        </div>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </PortalCard>
        </div>

        <PortalCard title="Рецензии и напътствия от преподавателя">
          {notes.length === 0 ? (
            <p className="text-muted">Все още няма рецензии.</p>
          ) : (
            <ol className="relative space-y-5 border-l-2 border-lavender pl-6">
              {notes.map((n) => (
                <li key={n.id} className="relative">
                  <span className="absolute -left-[33px] top-1 size-4 rounded-full border-4 border-white bg-violet shadow-soft" aria-hidden />
                  <p className="num text-sm text-muted">
                    {formatDate(n.date)} · {n.teacher}
                  </p>
                  <div className="mt-2 grid gap-3 md:grid-cols-2">
                    <div className="rounded-2xl bg-paper p-4">
                      <p className="text-xs font-bold text-muted">Рецензия</p>
                      <p className="mt-1 leading-relaxed">{n.review}</p>
                    </div>
                    <div className="rounded-2xl bg-lime-soft p-4">
                      <p className="text-xs font-bold text-lime-chip-ink">Напътствие</p>
                      <p className="mt-1 leading-relaxed">{n.recommendation}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </PortalCard>
      </div>
    </div>
  );
}
