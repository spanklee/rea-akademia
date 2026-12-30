"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PortalCard } from "@/components/portal/PortalCard";
import { ActionHint } from "@/components/ui/Affordance";
import { CalendarButton } from "@/components/ui/CalendarButton";
import { CheckBurst, Sparks } from "@/components/ui/Celebrate";
import { EmptyState } from "@/components/ui/NotebookArt";
import { matches, SearchField } from "@/components/ui/SearchField";
import { TabPills } from "@/components/ui/TabPills";
import { ASSIGNMENT_STATUS, assignmentsForStudent, canSubmit, daysUntil, dueLabel, isOverdue } from "@/lib/assignments";
import { DEMO_TODAY, portalToday } from "@/lib/demoClock";
import { ERROR_TAGS } from "@/lib/errorTags";
import { cn, formatBytes, formatDate, formatDateTime } from "@/lib/format";
import { assignmentEvent } from "@/lib/ics";
import { courseTitle } from "@/lib/lessons";
import { uploadAssignmentFile, validateFile } from "@/lib/storage";
import { useStore } from "@/lib/store";
import type { Assignment } from "@/types";
import { AttachmentList } from "./AttachmentList";

// „За следващия път“ — задачите и домашните на ученика с краен срок и симулация на предаване.
// Видимо само за самия ученик, родителя му, преподавателя на групата и администратора.
// „Заседнах тук“ (чернова на мисълта) не е провал: задачата остава отворена и не се брои за просрочена.

const STUCK_MAX = 280;
const CELEBRATE_MS = 750;

function DueBlock({ a, today }: { a: Assignment; today: string }) {
  const d = daysUntil(a.dueDate, today);
  const late = isOverdue(a, today);
  const soon = a.status === "assigned" && d >= 0 && d <= 2;
  const done = a.status === "submitted" || a.status === "reviewed";
  return (
    <div
      className={cn(
        "num relative grid w-[4.5rem] shrink-0 place-items-center rounded-2xl py-2 text-center ring-1",
        late
          ? "bg-overdue-soft text-overdue-ink ring-overdue-ink/30"
          : soon
            ? "bg-soon-soft text-soon-ink ring-soon-ink/25"
            : done
              ? "bg-done-soft text-done-ink ring-done-ink/25"
              : "bg-card text-ink ring-ink/8",
      )}
    >
      <span className="text-xl font-bold leading-none">{Number(a.dueDate.slice(8, 10))}</span>
      <span className="mt-1 text-[11px] font-semibold">{formatDate(a.dueDate).split(" ")[1]}</span>
      {done && (
        <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-ok text-on-ok shadow-float-sm" aria-hidden>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
      )}
    </div>
  );
}

/** Чипове с типовете грешки от учителския преглед + подсказка. */
export function ErrorTagChips({ tags, withHints }: { tags: Assignment["errorTags"]; withHints?: boolean }) {
  if (!tags?.length) return null;
  return (
    <div className="space-y-2">
      <ul className="flex flex-wrap gap-1.5" aria-label="Типове грешки">
        {tags.map((t) => (
          <li key={t} className="chip inline-flex items-center gap-1 rounded-full bg-overdue-soft px-2.5 py-0.5 text-xs font-semibold text-overdue-ink">
            <span aria-hidden>●</span> {ERROR_TAGS[t].label}
          </li>
        ))}
      </ul>
      {withHints && (
        <ul className="space-y-1 text-sm text-ink-3">
          {tags.map((t) => (
            <li key={t}>
              <span className="font-semibold text-ink">{ERROR_TAGS[t].label}:</span> {ERROR_TAGS[t].hint}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AssignmentCard({ a, today, defaultOpen = false, onSubmitted }: { a: Assignment; today: string; defaultOpen?: boolean; onSubmitted?: (title: string, kind: "done" | "stuck") => void }) {
  const { user, dispatch } = useStore();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(defaultOpen);
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [stuckOpen, setStuckOpen] = useState(false);
  const [stuckText, setStuckText] = useState("");
  const [burst, setBurst] = useState(0);
  const [pending, setPending] = useState<{ submission: Assignment["submission"] } | null>(null);
  const allowed = canSubmit(user, a);
  const d = daysUntil(a.dueDate, today);
  const st = ASSIGNMENT_STATUS[a.status];

  // Успех: първо искри и чекмарк около бутона, после картата плавно преминава към „Предадени“.
  useEffect(() => {
    if (!pending) return;
    const t = window.setTimeout(() => {
      dispatch({ type: "assignmentStatus", id: a.id, status: "submitted", submission: pending.submission });
      onSubmitted?.(a.title, "done");
    }, reduce ? 0 : CELEBRATE_MS);
    return () => window.clearTimeout(t);
  }, [pending, reduce, dispatch, a.id, a.title, onSubmitted]);

  async function submit(withFile: boolean) {
    setErr(null);
    if (withFile && !file) return setErr("Изберете файл с решението.");
    setBusy(true);
    try {
      let submission: Assignment["submission"] = { note: "Отбелязано като готово" };
      if (withFile && file) {
        const res = await uploadAssignmentFile(a.id, "solution", file);
        submission = { fileName: file.name, sizeBytes: file.size, note: res.path.startsWith("mock://") ? "демо качване" : undefined };
      }
      setFile(null);
      setBurst((b) => b + 1);
      setPending({ submission });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Неуспешно качване.");
      setBusy(false);
    }
  }

  function sendStuck() {
    const note = stuckText.trim();
    if (note.length < 5) return setErr("Опиши с няколко думи къде заседна — така насоката ще е точна.");
    setErr(null);
    dispatch({ type: "assignmentStatus", id: a.id, status: "stuck", stuckNote: note });
    setStuckOpen(false);
    setStuckText("");
    onSubmitted?.(a.title, "stuck");
  }

  const celebrating = !!pending;

  return (
    <motion.li
      layout={reduce ? false : "position"}
      initial={false}
      exit={reduce ? { opacity: 0 } : { opacity: 0, x: 24, scale: 0.98, transition: { duration: 0.28 } }}
      className={cn("relative rounded-2xl transition-shadow", open ? "surface-raised" : "surface-flat", celebrating && "ring-2 ring-ok/50")}
    >
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="group card-action flex w-full items-start gap-4 rounded-2xl p-4 text-left">
        <DueBlock a={a} today={today} />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug text-ink">{a.title}</span>
          <span className="mt-0.5 block text-sm text-ink-3">{a.topic}</span>
          <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
            {isOverdue(a, today) ? <Badge tone="danger">Просрочено</Badge> : <Badge tone={st.tone}>{st.label}</Badge>}
            {a.status === "assigned" && <span className={cn("num font-semibold", d < 0 ? "text-overdue" : "text-ink-3")}>{dueLabel(d)}</span>}
            {a.guidance && a.status === "assigned" && <Badge tone="mint">Има насока</Badge>}
            {a.status === "reviewed" && a.errorTags?.length ? <span className="font-semibold text-overdue-ink">{a.errorTags.length} {a.errorTags.length === 1 ? "бележка" : "бележки"} за грешки</span> : null}
            <span>{a.scope === "individual" ? "Лична задача" : "За целия курс"}</span>
          </span>
        </span>
        <ActionHint open={open} className="mt-0.5" />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={reduce ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="space-y-4 border-t border-line p-4">
              <p className="text-[15px] leading-relaxed text-ink">{a.instructions}</p>
              <AttachmentList items={a.attachments} />
              <p className="text-xs text-ink-3">
                Дадена от {a.createdBy} · {courseTitle(a.courseId)}
              </p>

              {a.stuckNote && (
                <div className="pattern-ruled rounded-xl bg-paper p-3 text-sm ring-1 ring-ink/8">
                  <p className="font-semibold text-ink">Чернова на мисълта{a.stuckAt ? ` · ${formatDateTime(a.stuckAt)}` : ""}</p>
                  <p className="mt-1 font-serif italic text-ink">„{a.stuckNote}“</p>
                  {a.status === "stuck" && <p className="mt-1 text-xs text-ink-3">Изпратено на преподавателя. Не се брои за пропусната задача.</p>}
                </div>
              )}
              {a.guidance && (
                <p className="rounded-xl bg-mint-soft p-3 text-sm text-ink">
                  <span className="font-semibold">Насока от преподавателя: </span>
                  {a.guidance}
                </p>
              )}

              {a.submission && (
                <div className="rounded-xl bg-card p-3 text-sm ring-1 ring-ink/8">
                  <p className="font-semibold text-ink">Предадено{a.submittedAt ? ` · ${formatDateTime(a.submittedAt)}` : ""}</p>
                  {a.submission.fileName && (
                    <p className="num text-ink-3">
                      {a.submission.fileName}
                      {a.submission.sizeBytes ? ` · ${formatBytes(a.submission.sizeBytes)}` : ""}
                      {a.submission.note ? ` · ${a.submission.note}` : ""}
                    </p>
                  )}
                  {!a.submission.fileName && a.submission.note && <p className="text-ink-3">{a.submission.note}</p>}
                </div>
              )}
              {a.teacherComment && (
                <p className="rounded-xl bg-mint-soft p-3 text-sm text-ink">
                  <span className="font-semibold">Коментар на преподавателя: </span>
                  {a.teacherComment}
                </p>
              )}
              {a.status === "reviewed" && <ErrorTagChips tags={a.errorTags} withHints />}

              {allowed && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full bg-card px-4 text-sm font-semibold text-violet-deep ring-[1.5px] ring-violet/45 transition-colors hover:bg-lilac has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-(--focus-ring)">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
                        <path d="M21 12.5l-8.6 8.6a5 5 0 0 1-7.1-7.1l9.2-9.2a3.3 3.3 0 0 1 4.7 4.7l-9.2 9.2a1.7 1.7 0 0 1-2.4-2.4L16 8" />
                      </svg>
                      {file ? `Файл: ${file.name}` : "Избери решение (снимка/PDF)"}
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="sr-only"
                        onChange={(e) => {
                          const f = e.target.files?.[0] ?? null;
                          const v = f ? validateFile(f) : null;
                          setErr(v);
                          setFile(v ? null : f);
                        }}
                      />
                    </label>
                    <span className="relative inline-flex flex-wrap gap-2">
                      <Button size="sm" onClick={() => submit(true)} disabled={busy || !file}>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                          <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
                        </svg>
                        {busy && !celebrating ? "Качване…" : "Качи решение"}
                      </Button>
                      <span className="relative inline-flex">
                      <Sparks burstKey={burst} />
                      <Button size="sm" variant="success" onClick={() => !celebrating && submit(false)} disabled={busy && !celebrating} aria-live="polite">
                        {celebrating ? (
                          <CheckBurst size={16} />
                        ) : (
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden>
                            <path d="M5 12.5l4.5 4.5L19 7.5" />
                          </svg>
                        )}
                        {celebrating ? "Предадено!" : "Предай като готово"}
                      </Button>
                      </span>
                    </span>
                    {a.status === "assigned" && !stuckOpen && (
                      <Button size="sm" variant="ghost" onClick={() => setStuckOpen(true)} disabled={busy}>
                        Заседнах тук
                      </Button>
                    )}
                    <CalendarButton variant="ghost" label="В календара" events={() => [assignmentEvent(a)]} fileName={`srok-${a.dueDate}.ics`} />
                  </div>

                  <AnimatePresence initial={false}>
                    {stuckOpen && (
                      <motion.div
                        initial={reduce ? false : { opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="pattern-ruled space-y-2 rounded-xl bg-paper p-3 ring-1 ring-violet/25"
                      >
                        <label htmlFor={`stuck-${a.id}`} className="block text-sm font-semibold text-ink">
                          Чернова на мисълта — къде заседна?
                        </label>
                        <p className="text-xs text-ink-3">Не е провал: преподавателят ще ти върне насока, а задачата остава отворена.</p>
                        <textarea
                          id={`stuck-${a.id}`}
                          value={stuckText}
                          maxLength={STUCK_MAX}
                          onChange={(e) => setStuckText(e.target.value)}
                          rows={3}
                          placeholder="Напр. „Стигнах до уравнението, но не знам как да махна модула.“"
                          className="w-full rounded-xl bg-card p-3 font-serif text-[15px] text-ink ring-1 ring-ink/12 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <Button size="sm" onClick={sendStuck}>
                            Изпрати на преподавателя
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setStuckOpen(false)}>
                            Отказ
                          </Button>
                          <span className="num ml-auto text-xs text-ink-3">
                            {stuckText.length}/{STUCK_MAX}
                          </span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
              {err && (
                <p role="alert" className="text-sm font-semibold text-danger">
                  {err}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

type Filter = "all" | "overdue" | "done";

export function NextTimePanel({ studentId, readOnly }: { studentId: string; readOnly?: boolean }) {
  const { state, user } = useStore();
  const reduce = useReducedMotion();
  const today = portalToday();
  const { open, done } = useMemo(() => assignmentsForStudent(state.assignments, user, studentId, state.portal), [state.assignments, user, studentId, state.portal]);
  const overdue = useMemo(() => open.filter((a) => isOverdue(a, today)), [open, today]);
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [showDone, setShowDone] = useState(false);
  const [confirm, setConfirm] = useState<{ title: string; kind: "done" | "stuck" } | null>(null);

  // Дискретно потвърждение — изчезва само; таймерът се чисти при смяна/демонтиране.
  useEffect(() => {
    if (!confirm) return;
    const t = window.setTimeout(() => setConfirm(null), 4500);
    return () => window.clearTimeout(t);
  }, [confirm]);

  const base = filter === "overdue" ? overdue : filter === "done" ? done : open;
  const list = base.filter((a) => matches(q, a.title, a.topic, a.instructions));
  const doneShown = done.filter((a) => matches(q, a.title, a.topic, a.instructions));
  const empty = q
    ? { title: "Нищо не съвпада с търсенето", body: `Няма задача с „${q.trim()}“. Опитай с тема, напр. „дроби“.`, art: "marginalia" as const }
    : filter === "overdue"
      ? { title: "Няма просрочени задачи", body: "Всичко е навреме. Браво!", art: "geometry" as const }
      : filter === "done"
        ? { title: "Още няма предадени задачи", body: "Предадените и прегледаните ще се събират тук.", art: "axes" as const }
        : { title: "Свободно до следващия час", body: "Новите задачи от преподавателя ще се появят тук.", art: "axes" as const };

  return (
    <PortalCard
      title="За следващия път"
      action={
        <div className="flex flex-wrap items-center gap-2">
          {readOnly && <Badge tone="gray">Само за преглед</Badge>}
          <CalendarButton events={() => open.map(assignmentEvent)} fileName="rea-srokove.ics" label="Сроковете в календар" />
        </div>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <TabPills<Filter>
          size="sm"
          label="Филтър на задачите"
          value={filter}
          onChange={setFilter}
          items={[
            { id: "all", label: <>Всички <span className="num opacity-70">{open.length}</span></> },
            { id: "overdue", label: <>Просрочени <span className={cn("num", overdue.length ? "text-overdue" : "opacity-70")}>{overdue.length}</span></> },
            {
              id: "done",
              label: (
                <>
                  Предадени{" "}
                  <motion.span key={done.length} initial={reduce ? false : { scale: 1.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 15 }} className="num inline-block opacity-70">
                    {done.length}
                  </motion.span>
                </>
              ),
            },
          ]}
        />
        <SearchField value={q} onChange={setQ} label="Търсене в задачите" placeholder="Търси по тема или задача…" className="min-w-52 flex-1 sm:max-w-xs" />
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-ink-3 shadow-flat"
          title="Няма сървър: предаванията и статусите се записват в localStorage на този браузър."
        >
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-soon" />
          Демо · {formatDate(DEMO_TODAY)} · само в този браузър
        </span>
      </div>

      <div aria-live="polite">
        <AnimatePresence>
          {confirm && (
            <motion.p
              role="status"
              initial={reduce ? false : { opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 28 }}
              className={cn("mb-3 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold", confirm.kind === "done" ? "bg-done-soft text-done-ink" : "bg-info-soft text-info-ink")}
            >
              <CheckBurst size={18} />
              {confirm.kind === "done" ? `Предадено: „${confirm.title}“. Преподавателят ще го види в своя изглед.` : `Изпратено: „${confirm.title}“ — ще получиш насока. Задачата остава отворена.`}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {list.length === 0 ? (
        <EmptyState art={empty.art} title={empty.title}>
          {empty.body}
        </EmptyState>
      ) : (
        <ul className="space-y-2.5">
          <AnimatePresence initial={false} mode="popLayout">
            {list.map((a, i) => (
              <AssignmentCard key={a.id} a={a} today={today} defaultOpen={filter === "all" && !q && i === 0} onSubmitted={(title, kind) => setConfirm({ title, kind })} />
            ))}
          </AnimatePresence>
        </ul>
      )}

      {filter === "all" && doneShown.length > 0 && (
        <div className="mt-5">
          <Button size="sm" variant="secondary" onClick={() => setShowDone((v) => !v)} aria-expanded={showDone}>
            {showDone ? "Скрий предадените" : `Предадени и прегледани (${doneShown.length})`}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden className={cn("transition-transform duration-200", showDone && "rotate-180")}>
              <path d="M6 9l6 6 6-6" />
            </svg>
          </Button>
          {showDone && (
            <ul className="mt-3 space-y-2.5">
              <AnimatePresence initial={false}>
                {doneShown.map((a) => (
                  <AssignmentCard key={a.id} a={a} today={today} />
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
      )}
    </PortalCard>
  );
}

/** Брой незавършени задачи — за етикета на таба. */
export function useOpenAssignmentsCount(studentId: string): number {
  const { state, user } = useStore();
  return useMemo(() => assignmentsForStudent(state.assignments, user, studentId, state.portal).open.length, [state.assignments, user, studentId, state.portal]);
}
