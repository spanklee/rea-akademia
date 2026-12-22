"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { TabPills } from "@/components/ui/TabPills";
import { REVIEW_TEMPLATES } from "@/data/curriculum";
import { TopicOverview } from "./TopicOverview";
import { LessonArchive } from "@/components/lessons/LessonArchive";
import { AssignDialog, GroupAssignments } from "@/components/assignments/TeacherAssignments";
import { courseIdForGroupCode } from "@/lib/lessons";

type TeacherViewTab = "group" | "entry" | "topics" | "lessons";
const TEACHER_VIEWS: { id: TeacherViewTab; label: string }[] = [
  { id: "group", label: "Група" },
  { id: "entry", label: "Нанасяне" },
  { id: "topics", label: "Преглед по тема" },
  { id: "lessons", label: "Уроци" },
];
import { cn, formatDate, todayLocal, uid } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { AttendanceMark, GradeRecord, PortalUser } from "@/types";
import { PortalCard } from "./PortalCard";
import { MARK_TONE } from "./StudentView";

const MARKS: AttendanceMark[] = ["присъства", "закъснява", "извинен", "отсъства"];
type Tab = "оценка" | "присъствие" | "рецензия";

export function TeacherView({ user }: { user: PortalUser }) {
  const { state, dispatch } = useStore();
  const p = state.portal;
  const groups = p.groups.filter((g) => user.groupIds?.includes(g.id));
  const [groupId, setGroupId] = useState(groups[0]?.id ?? "");
  const [tab, setTab] = useState<Tab>("оценка");
  const [view, setView] = useState<TeacherViewTab>("group");
  const [assignOpen, setAssignOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const group = groups.find((g) => g.id === groupId);
  const courseIdForGroup = group ? courseIdForGroupCode(group.courseCode) : undefined;
  // Малък списък — изчислява се директно (React Compiler мемоизира автоматично).
  const roster = p.students.filter((s) => group?.studentIds.includes(s.id));

  const [date, setDate] = useState(todayLocal());
  const [marks, setMarks] = useState<Record<string, AttendanceMark>>({});

  // Таймерът на съобщението се рестартира при нов toast и се изчиства при unmount.
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);
  function flash(msg: string) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = setTimeout(() => {
      setToast(null);
      toastTimer.current = null;
    }, 2600);
  }

  function stat(studentId: string) {
    const gs = p.grades.filter((g) => g.studentId === studentId && g.groupId === groupId);
    const as = p.attendance.filter((a) => a.studentId === studentId && a.groupId === groupId);
    const avg = gs.length ? gs.reduce((s, g) => s + g.value, 0) / gs.length : null;
    const pct = as.length ? Math.round((as.filter((a) => a.mark === "присъства" || a.mark === "закъснява").length / as.length) * 100) : null;
    const last = [...gs].sort((a, b) => b.date.localeCompare(a.date))[0];
    return { avg, pct, last };
  }

  function submitGrade(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const studentId = String(fd.get("student"));
    const topic = String(fd.get("topic") ?? "").trim();
    if (!studentId || !topic) return flash("Изберете ученик и въведете тема.");
    const rec: GradeRecord = {
      id: uid("gr"),
      studentId,
      groupId,
      date: String(fd.get("date")) || todayLocal(),
      value: Number(fd.get("value")) as GradeRecord["value"],
      topic,
      kind: String(fd.get("kind")) as GradeRecord["kind"],
      teacher: user.name,
    };
    dispatch({ type: "grade", record: rec });
    e.currentTarget.reset();
    flash(`Оценка ${rec.value} е записана за ${roster.find((s) => s.id === studentId)?.name}.`);
  }

  function saveAttendance() {
    const entries = roster.map((s) => [s.id, marks[s.id] ?? currentMark(s.id) ?? "присъства"] as const);
    entries.forEach(([studentId, mark]) => dispatch({ type: "attendance", studentId, groupId, date, mark }));
    setMarks({});
    flash(`Присъствието за ${formatDate(date)} е запазено (${entries.length} ученици).`);
  }

  function currentMark(studentId: string): AttendanceMark | undefined {
    return p.attendance.find((a) => a.studentId === studentId && a.groupId === groupId && a.date === date)?.mark;
  }

  // Рецензия: контролирани полета, за да могат шаблоните да ги допълват.
  const [noteStudent, setNoteStudent] = useState("");
  const [review, setReview] = useState("");
  const [recommendation, setRecommendation] = useState("");

  /** Добавя/премахва изречението на шаблона в съответното поле. */
  function toggleTemplate(t: (typeof REVIEW_TEMPLATES)[number]) {
    const on = review.includes(t.review);
    const edit = (text: string, part: string | undefined) => {
      if (!part) return text;
      if (on) return text.replace(part, "").replace(/\s{2,}/g, " ").trim();
      return text.includes(part) ? text : `${text.trim()} ${part}`.trim();
    };
    setReview((r) => edit(r, t.review));
    setRecommendation((r) => edit(r, t.recommendation));
  }

  function submitNote(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const rv = review.trim();
    const rc = recommendation.trim();
    if (!noteStudent || rv.length < 10 || rc.length < 10) return flash("Изберете ученик и попълнете рецензия и напътствие (поне 10 знака).");
    dispatch({ type: "note", note: { id: uid("n"), studentId: noteStudent, groupId, date: todayLocal(), teacher: user.name, review: rv, recommendation: rc } });
    setNoteStudent("");
    setReview("");
    setRecommendation("");
    flash("Рецензията е публикувана в профила на ученика.");
  }

  const feed = [
    ...p.grades.filter((g) => g.groupId === groupId && g.teacher === user.name).map((g) => ({ id: g.id, date: g.date, text: `Оценка ${g.value} — ${p.students.find((s) => s.id === g.studentId)?.name}`, sub: g.topic })),
    ...p.notes.filter((n) => n.groupId === groupId && n.teacher === user.name).map((n) => ({ id: n.id, date: n.date, text: `Рецензия — ${p.students.find((s) => s.id === n.studentId)?.name}`, sub: n.recommendation })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  if (groups.length === 0) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl bg-card p-8 shadow-soft ring-1 ring-ink/8">
        <p className="text-sm font-semibold text-ink-3">Преподавател{user.subject ? ` · ${user.subject}` : ""}</p>
        <h1 className="mt-1 text-3xl font-bold">{user.name}</h1>
        <p className="mt-3 text-[17px] text-ink-3">Все още нямате зачислени групи. Администраторът ще ви ги добави от раздел „Акаунти“.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-muted">Преподавател</p>
          <h1 className="text-[clamp(1.8rem,3vw,2.4rem)] font-bold leading-tight">{user.name}</h1>
        </div>
        <div role="tablist" aria-label="Група" className="flex flex-wrap gap-2">
          {groups.map((g) => (
            <button
              key={g.id}
              role="tab"
              aria-selected={g.id === groupId}
              onClick={() => setGroupId(g.id)}
              className={cn("min-h-11 rounded-2xl px-4 text-left text-sm font-semibold", g.id === groupId ? "bg-violet text-on-violet shadow-soft" : "bg-card text-ink ring-1 ring-ink/10 hover:ring-violet/40")}
            >
              {g.name}
              <span className={cn("num ml-2 text-xs", g.id === groupId ? "text-on-violet-muted" : "text-muted")}>{g.courseCode}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabPills label="Раздели" value={view} onChange={setView} items={TEACHER_VIEWS} />
        {group && (
          <Button onClick={() => setAssignOpen(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
              <path d="M12 5v14M5 12h14" />
            </svg>
            Качи задача за следващия път
          </Button>
        )}
      </div>
      {group && <AssignDialog open={assignOpen} onClose={() => setAssignOpen(false)} group={group} roster={roster} onDone={flash} />}

      {view === "group" && (
        <>
      <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
        <PortalCard title={`Списък на групата (${roster.length})`} action={group && <Badge tone="gray">{group.sessions.map((s) => `${s.day} ${s.from}–${s.to}`).join(", ")}</Badge>}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] text-left text-sm">
              <thead>
                <tr className="text-muted">
                  <th className="pb-2 font-semibold">Ученик</th>
                  <th className="pb-2 font-semibold">Среден</th>
                  <th className="pb-2 font-semibold">Присъствие</th>
                  <th className="pb-2 font-semibold">Последна оценка</th>
                </tr>
              </thead>
              <tbody>
                {roster.map((s) => {
                  const st = stat(s.id);
                  return (
                    <tr key={s.id} className="border-t border-line">
                      <td className="py-3 font-semibold">{s.name}</td>
                      <td className="num py-3">{st.avg ? st.avg.toFixed(2) : "—"}</td>
                      <td className="py-3">
                        {st.pct != null ? (
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-20 overflow-hidden rounded-full bg-paper">
                              <div className="h-full rounded-full bg-violet" style={{ width: `${st.pct}%` }} />
                            </div>
                            <span className="num">{st.pct}%</span>
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="num py-3 text-muted">{st.last ? `${st.last.value} · ${formatDate(st.last.date)}` : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </PortalCard>

        <PortalCard title="Последни записи">
          {feed.length === 0 ? (
            <p className="text-muted">Записите, които нанесете, ще се появят тук и веднага в профила на ученика.</p>
          ) : (
            <ul className="space-y-3">
              <AnimatePresence initial={false}>
                {feed.map((f) => (
                  <motion.li key={f.id} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="rounded-2xl bg-paper p-3">
                    <p className="text-sm font-semibold">{f.text}</p>
                    <p className="truncate text-sm text-muted">{f.sub}</p>
                    <p className="num text-xs text-muted">{formatDate(f.date)}</p>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </PortalCard>
      </div>
          {group && <GroupAssignments group={group} roster={roster} />}
        </>
      )}
      {view === "entry" && (
        <>
      <PortalCard
        title="Нанасяне"
        action={
          <TabPills label="Вид запис" size="sm" value={tab} onChange={setTab} items={(["оценка", "присъствие", "рецензия"] as Tab[]).map((t) => ({ id: t, label: <span className="capitalize">{t}</span> }))} />
        }
      >
        {tab === "оценка" && (
          <form onSubmit={submitGrade} className="grid gap-4 md:grid-cols-6" noValidate>
            <div className="md:col-span-2">
              <Field label="Ученик" htmlFor="t-student">
                <Select id="t-student" name="student" defaultValue="">
                  <option value="">Изберете…</option>
                  {roster.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <div className="md:col-span-2">
              <Field label="Тема" htmlFor="t-topic">
                <Input id="t-topic" name="topic" placeholder="Напр. Уравнения с модули" />
              </Field>
            </div>
            <Field label="Вид" htmlFor="t-kind">
              <Select id="t-kind" name="kind" defaultValue="текуща">
                <option value="текуща">Текуща</option>
                <option value="контролна">Контролна</option>
                <option value="домашна">Домашна</option>
              </Select>
            </Field>
            <Field label="Дата" htmlFor="t-date">
              <Input id="t-date" name="date" type="date" defaultValue={todayLocal()} />
            </Field>
            <fieldset className="md:col-span-4">
              <legend className="mb-1.5 text-sm font-semibold">Оценка</legend>
              <div className="flex gap-2">
                {[2, 3, 4, 5, 6].map((v) => (
                  <label key={v} className="cursor-pointer">
                    <input type="radio" name="value" value={v} defaultChecked={v === 5} className="peer sr-only" />
                    <span className="num grid size-12 place-items-center rounded-2xl bg-paper text-lg font-bold text-muted ring-1 ring-ink/10 peer-checked:bg-violet peer-checked:text-on-violet peer-focus-visible:ring-2 peer-focus-visible:ring-violet">
                      {v}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="flex items-end md:col-span-2">
              <Button type="submit" className="w-full">
                Запиши оценката
              </Button>
            </div>
          </form>
        )}

        {tab === "присъствие" && (
          <div>
            <div className="mb-4 flex flex-wrap items-end gap-4">
              <Field label="Дата на занятието" htmlFor="t-adate">
                <Input id="t-adate" type="date" value={date} onChange={(e) => { setDate(e.target.value); setMarks({}); }} />
              </Field>
              <Button variant="secondary" onClick={() => setMarks(Object.fromEntries(roster.map((s) => [s.id, "присъства" as AttendanceMark])))}>
                Всички присъстват
              </Button>
            </div>
            <ul className="divide-y divide-line">
              {roster.map((s) => {
                const cur = marks[s.id] ?? currentMark(s.id);
                return (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <span className="font-semibold">{s.name}</span>
                    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={`Присъствие на ${s.name}`}>
                      {MARKS.map((m) => (
                        <button
                          key={m}
                          role="radio"
                          aria-checked={cur === m}
                          onClick={() => setMarks((x) => ({ ...x, [s.id]: m }))}
                          className={cn("min-h-9 rounded-full px-3 text-xs font-semibold capitalize ring-1", cur === m ? cn(MARK_TONE[m], "ring-transparent") : "bg-card text-muted ring-ink/10 hover:ring-violet/40")}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
            <Button className="mt-4" onClick={saveAttendance}>
              Запази присъствието
            </Button>
          </div>
        )}

        {tab === "рецензия" && (
          <form onSubmit={submitNote} className="grid gap-4 md:grid-cols-2" noValidate>
            <div className="md:col-span-2 md:max-w-sm">
              <Field label="Ученик" htmlFor="t-nstudent">
                <Select id="t-nstudent" name="student" value={noteStudent} onChange={(e) => setNoteStudent(e.target.value)}>
                  <option value="">Изберете…</option>
                  {roster.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <fieldset className="md:col-span-2">
              <legend className="mb-2 flex w-full flex-wrap items-center justify-between gap-2 text-sm font-semibold text-ink">
                <span>Бързи шаблони</span>
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  title="Скоро: AI ще предлага чернова на рецензията по оценките и бележките — вие я одобрявате."
                  className="inline-flex min-h-8 cursor-not-allowed items-center gap-1.5 rounded-full bg-lilac px-3 text-xs font-semibold text-ink-3"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z" />
                  </svg>
                  Сглоби рецензия с AI · Скоро
                </button>
              </legend>
              <div className="flex flex-wrap gap-2">
                {REVIEW_TEMPLATES.map((t) => {
                  const on = review.includes(t.review);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleTemplate(t)}
                      className={cn(
                        "inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold ring-1 transition-[background-color,transform] active:scale-[.97]",
                        on
                          ? t.tone === "plus"
                            ? "bg-done-soft text-done-ink ring-done-ink/40"
                            : "bg-soon-soft text-soon-ink ring-soon-ink/30"
                          : "bg-paper text-ink ring-ink/12 hover:ring-violet/40",
                      )}
                    >
                      <span aria-hidden>{on ? "✓" : t.tone === "plus" ? "+" : "!"}</span>
                      {t.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 text-sm text-ink-3">Шаблонът добавя изречение в рецензията (и напътствие, ако има). Повторен клик го премахва.</p>
            </fieldset>
            <Field label="Рецензия" htmlFor="t-review" hint="Какво се получава добре и къде има пропуски.">
              <Textarea id="t-review" name="review" rows={4} value={review} onChange={(e) => setReview(e.target.value)} />
            </Field>
            <Field label="Препоръка / напътствие" htmlFor="t-rec" hint="Конкретна задача до следващото занятие.">
              <Textarea id="t-rec" name="recommendation" rows={4} value={recommendation} onChange={(e) => setRecommendation(e.target.value)} />
            </Field>
            <div className="md:col-span-2">
              <Button type="submit">Публикувай в профила</Button>
            </div>
          </form>
        )}
      </PortalCard>
        </>
      )}
      {view === "topics" && (
        <>
      <TopicOverview grades={p.grades.filter((g) => g.groupId === groupId)} roster={roster} />
        </>
      )}
      {view === "lessons" && <LessonArchive courseIds={courseIdForGroup ? [courseIdForGroup] : []} groupCodes={group ? [group.courseCode] : undefined} title="Архив на уроците на групата" />}

      <AnimatePresence>
        {toast && (
          <motion.div role="status" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-night px-5 py-3 text-sm font-semibold text-white shadow-lift">
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
