"use client";

import { useMemo } from "react";
import { Badge } from "@/components/ui/Badge";
import { CalendarButton } from "@/components/ui/CalendarButton";
import { InkBlob, SketchMarginalia } from "@/components/ui/NotebookArt";
import { daysUntil, isOverdue } from "@/lib/assignments";
import { DEMO_TODAY, portalToday } from "@/lib/demoClock";
import { ERROR_TAGS, errorLedger } from "@/lib/errorTags";
import { formatDate } from "@/lib/format";
import { assignmentEvent } from "@/lib/ics";
import type { Assignment, AttendanceRecord, ErrorTag, GradeRecord, PortalGroup } from "@/types";

// „Семеен брифинг“ — един екран за родителя: какво мина добре тази седмица, какво предстои
// и един въпрос към детето. Изчислява се локално от дневника, без AI.

const QUESTION: Record<ErrorTag, string> = {
  calc: "Покажи ми как проверяваш дали сметката ти е вярна — какво правиш накрая?",
  units: "Ако пътуваш 45 минути, колко часа е това? Как го разбра?",
  condition: "Разкажи ми с твои думи какво се търси в последната задача, преди да я решиш.",
  drawing: "Можеш ли да ми начертаеш задачата и да покажеш кои елементи са равни?",
  reasoning: "Защо тази стъпка е вярна? Убеди ме, все едно съм учител.",
  notation: "Покажи ми как подреждаш решението — данни, формула, отговор.",
};

function addDays(d: string, n: number): string {
  const [y, m, dd] = d.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, dd! + n)).toISOString().slice(0, 10);
}

export function FamilyBriefing({
  childName,
  grades,
  attendance,
  assignments,
  groups,
}: {
  childName: string;
  grades: GradeRecord[];
  attendance: AttendanceRecord[];
  assignments: Assignment[];
  groups: PortalGroup[];
}) {
  const today = portalToday();
  const from = addDays(today, -7);
  const to = addDays(today, 7);
  const first = childName.split(" ")[0] ?? childName;

  const b = useMemo(() => {
    const weekGrades = grades.filter((g) => g.date > from && g.date <= today);
    const good = weekGrades.filter((g) => g.value >= 5);
    const weekAtt = attendance.filter((a) => a.date > from && a.date <= today);
    const present = weekAtt.filter((a) => a.mark === "присъства" || a.mark === "закъснява").length;
    const submittedWeek = assignments.filter((a) => (a.status === "submitted" || a.status === "reviewed") && (a.submittedAt ?? "").slice(0, 10) > from);
    const clean = assignments.filter((a) => a.status === "reviewed" && !a.errorTags?.length && (a.reviewedAt ?? "").slice(0, 10) > from);
    const upcoming = assignments.filter((a) => a.status === "assigned" && a.dueDate >= today && a.dueDate <= to).sort((x, y) => x.dueDate.localeCompare(y.dueDate));
    const overdue = assignments.filter((a) => isOverdue(a, today));
    const stuck = assignments.filter((a) => a.status === "stuck");
    const top = errorLedger(assignments)[0];

    const wins: string[] = [];
    if (good.length) wins.push(`${good.length === 1 ? "Оценка" : `${good.length} оценки`} ${good.map((g) => g.value).join(", ")} — ${[...new Set(good.map((g) => g.topic))].join(", ")}.`);
    if (weekAtt.length) wins.push(`Присъствие: ${present} от ${weekAtt.length} занятия тази седмица.`);
    if (submittedWeek.length) wins.push(`Предадени задачи: ${submittedWeek.length}.`);
    if (clean.length) wins.push(`${clean.length === 1 ? "Една задача е прегледана" : `${clean.length} задачи са прегледани`} без бележки за грешки.`);
    if (!wins.length) {
      const last = [...grades].sort((x, y) => y.date.localeCompare(x.date)).find((g) => g.value >= 5);
      if (last) wins.push(`Последна силна оценка: ${last.value} по „${last.topic}“ (${formatDate(last.date)}).`);
    }

    const next: string[] = upcoming.map((a) => `${a.title} — срок ${formatDate(a.dueDate)} (${daysUntil(a.dueDate, today) === 0 ? "днес" : `след ${daysUntil(a.dueDate, today)} дни`})`);
    for (const g of groups) for (const s of g.sessions) next.push(`Занятие: ${s.day}, ${s.from}–${s.to} · ${g.name}`);

    const watch: string[] = [];
    if (overdue.length) watch.push(`${overdue.length === 1 ? "1 задача е" : `${overdue.length} задачи са`} след срока: ${overdue.map((a) => `„${a.title}“`).join(", ")}.`);
    if (stuck.length) watch.push(`${first} е помолил/а за насока по ${stuck.length === 1 ? "една задача" : `${stuck.length} задачи`} — това е добър знак, не провал.`);
    if (top) watch.push(`Повтаряща се грешка: ${ERROR_TAGS[top.tag].label.toLowerCase()} (${top.count}×).`);

    const question = top ? QUESTION[top.tag] : upcoming[0] ? `Какво е най-трудното в „${upcoming[0].topic}“? Покажи ми една задача.` : "Коя задача от тази седмица ти хареса най-много и защо?";
    return { wins, next: next.slice(0, 5), watch, question, upcoming };
  }, [grades, attendance, assignments, groups, from, to, today, first]);

  return (
    <section aria-labelledby="brief-h" className="relative overflow-hidden rounded-[var(--radius-card)] p-5 surface-raised sm:p-6">
      <InkBlob tone="lime" className="no-print absolute -right-16 -top-16 w-80 opacity-80" />
      <SketchMarginalia className="no-print absolute bottom-4 right-6 hidden w-40 text-violet opacity-[0.12] md:block" />
      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-ink-3">
            Семеен брифинг · седмицата {formatDate(addDays(today, -6))} – {formatDate(today)}
          </p>
          <h2 id="brief-h" className="mt-1 text-2xl font-bold text-ink">
            Как върви {first} тази седмица
          </h2>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
          <Badge tone="gray">Демо · {formatDate(DEMO_TODAY)}</Badge>
          {b.upcoming.length > 0 && <CalendarButton events={() => b.upcoming.map(assignmentEvent)} fileName="rea-semeen-brifing.ics" label="Сроковете в календар" />}
        </div>
      </div>

      <div className="relative mt-5 grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl bg-done-soft p-4">
          <p className="font-bold text-done-ink">Мина добре</p>
          <ul className="mt-2 space-y-1.5 text-[15px] text-ink">
            {b.wins.length ? b.wins.map((w) => <li key={w}>✓ {w}</li>) : <li className="text-ink-3">Тази седмица още няма записи.</li>}
          </ul>
        </div>
        <div className="rounded-2xl bg-info-soft p-4">
          <p className="font-bold text-info-ink">Предстои</p>
          <ul className="mt-2 space-y-1.5 text-[15px] text-ink">
            {b.next.length ? b.next.map((w) => <li key={w}>→ {w}</li>) : <li className="text-ink-3">Няма задачи със срок в следващите 7 дни.</li>}
          </ul>
        </div>
        <div className="rounded-2xl bg-soon-soft p-4">
          <p className="font-bold text-soon-ink">Да обърнем внимание</p>
          <ul className="mt-2 space-y-1.5 text-[15px] text-ink">
            {b.watch.length ? b.watch.map((w) => <li key={w}>• {w}</li>) : <li className="text-ink-3">Нищо тревожно — продължавайте така.</li>}
          </ul>
        </div>
      </div>

      <div className="pattern-ruled relative mt-4 rounded-2xl bg-paper p-4 ring-1 ring-violet/20">
        <p className="text-sm font-semibold text-ink-3">Един въпрос към {first} тази вечер</p>
        <p className="mt-1 font-serif text-[19px] italic leading-relaxed text-ink">„{b.question}“</p>
        <p className="mt-1 text-xs text-ink-3">Целта е детето да обясни с думи — не да даде верния отговор.</p>
      </div>
    </section>
  );
}
