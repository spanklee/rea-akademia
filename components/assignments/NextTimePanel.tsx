"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PortalCard } from "@/components/portal/PortalCard";
import { ActionHint } from "@/components/ui/Affordance";
import { TabPills } from "@/components/ui/TabPills";
import { ASSIGNMENT_STATUS, assignmentsForStudent, canSubmit, daysUntil, dueLabel } from "@/lib/assignments";
import { cn, formatBytes, formatDate, formatDateTime, todayLocal } from "@/lib/format";
import { courseTitle } from "@/lib/lessons";
import { uploadAssignmentFile, validateFile } from "@/lib/storage";
import { useStore } from "@/lib/store";
import type { Assignment } from "@/types";
import { AttachmentList } from "./AttachmentList";

// „За следващия път“ — задачите и домашните на ученика с краен срок и симулация на предаване.
// Видимо само за самия ученик, родителя му, преподавателя на групата и администратора.

function DueBlock({ due, today, status }: { due: string; today: string; status: Assignment["status"] }) {
  const d = daysUntil(due, today);
  const late = status === "assigned" && d < 0;
  const soon = status === "assigned" && d >= 0 && d <= 2;
  return (
    <div
      className={cn(
        "num grid w-[4.5rem] shrink-0 place-items-center rounded-2xl py-2 text-center ring-1",
        late ? "bg-overdue-soft text-overdue-ink ring-overdue-ink/30" : soon ? "bg-soon-soft text-soon-ink ring-soon-ink/25" : "bg-card text-ink ring-ink/8",
      )}
    >
      <span className="text-xl font-bold leading-none">{Number(due.slice(8, 10))}</span>
      <span className="mt-1 text-[11px] font-semibold">{formatDate(due).split(" ")[1]}</span>
    </div>
  );
}

function AssignmentCard({ a, today, defaultOpen = false, onSubmitted }: { a: Assignment; today: string; defaultOpen?: boolean; onSubmitted?: (title: string) => void }) {
  const { user, dispatch } = useStore();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(defaultOpen);
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const allowed = canSubmit(user, a);
  const d = daysUntil(a.dueDate, today);
  const st = ASSIGNMENT_STATUS[a.status];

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
      dispatch({ type: "assignmentStatus", id: a.id, status: "submitted", submission });
      setFile(null);
      onSubmitted?.(a.title);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Неуспешно качване.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className={cn("rounded-2xl transition-shadow", open ? "surface-raised" : "surface-flat")}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="group card-action flex w-full items-start gap-4 rounded-2xl p-4 text-left">
        <DueBlock due={a.dueDate} today={today} status={a.status} />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug text-ink">{a.title}</span>
          <span className="mt-0.5 block text-sm text-ink-3">{a.topic}</span>
          <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
            {a.status === "assigned" && d < 0 ? <Badge tone="danger">Просрочено</Badge> : <Badge tone={st.tone}>{st.label}</Badge>}
            {a.status === "assigned" && <span className={cn("num font-semibold", d < 0 ? "text-overdue" : "text-ink-3")}>{dueLabel(d)}</span>}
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

              {allowed && (
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex min-h-10 cursor-pointer items-center rounded-full bg-card px-4 text-sm font-semibold text-violet-deep ring-1 ring-violet/30 hover:bg-lilac">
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
                  <Button size="sm" onClick={() => submit(true)} disabled={busy || !file}>
                    {busy ? "Качване…" : "Качи решение (mock)"}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => submit(false)} disabled={busy}>
                    Маркирай като готово
                  </Button>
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
    </li>
  );
}

type Filter = "all" | "overdue" | "done";

export function NextTimePanel({ studentId, readOnly }: { studentId: string; readOnly?: boolean }) {
  const { state, user } = useStore();
  const today = todayLocal();
  const { open, done } = useMemo(() => assignmentsForStudent(state.assignments, user, studentId, state.portal), [state.assignments, user, studentId, state.portal]);
  const overdue = useMemo(() => open.filter((a) => daysUntil(a.dueDate, today) < 0), [open, today]);
  const [filter, setFilter] = useState<Filter>("all");
  const [showDone, setShowDone] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);

  // Дискретно потвърждение — изчезва само; таймерът се чисти при смяна/демонтиране.
  useEffect(() => {
    if (!confirm) return;
    const t = window.setTimeout(() => setConfirm(null), 4500);
    return () => window.clearTimeout(t);
  }, [confirm]);

  const list = filter === "overdue" ? overdue : filter === "done" ? done : open;
  const empty =
    filter === "overdue"
      ? "Няма просрочени задачи. Браво!"
      : filter === "done"
        ? "Все още няма предадени задачи."
        : "Няма задачи за следващия път. Новите задачи от преподавателя ще се появят тук.";

  return (
    <PortalCard title="За следващия път" action={readOnly ? <Badge tone="gray">Само за преглед</Badge> : undefined}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <TabPills<Filter>
          size="sm"
          label="Филтър на задачите"
          value={filter}
          onChange={setFilter}
          items={[
            { id: "all", label: <>Всички <span className="num opacity-70">{open.length}</span></> },
            { id: "overdue", label: <>Просрочени <span className={cn("num", overdue.length ? "text-overdue" : "opacity-70")}>{overdue.length}</span></> },
            { id: "done", label: <>Предадени <span className="num opacity-70">{done.length}</span></> },
          ]}
        />
        <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-ink-3 shadow-flat" title="Няма сървър: предаванията и статусите се записват в localStorage на този браузър.">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-soon" />
          Демо · промените остават само в този браузър
        </span>
      </div>

      <div aria-live="polite" className="min-h-0">
        <AnimatePresence>
          {confirm && (
            <motion.p
              role="status"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-3 flex items-center gap-2 rounded-xl bg-done-soft px-3 py-2 text-sm font-semibold text-done-ink"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden>
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
              Предадено: „{confirm}“. Преподавателят ще го види в своя изглед.
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {list.length === 0 ? (
        <p className="rounded-2xl p-5 text-[15px] text-ink-3 surface-flat">{empty}</p>
      ) : (
        <ul className="space-y-2.5">
          {list.map((a, i) => (
            <AssignmentCard key={a.id} a={a} today={today} defaultOpen={filter === "all" && i === 0} onSubmitted={setConfirm} />
          ))}
        </ul>
      )}

      {filter === "all" && done.length > 0 && (
        <div className="mt-5">
          <Button size="sm" variant="secondary" onClick={() => setShowDone((v) => !v)} aria-expanded={showDone}>
            {showDone ? "Скрий предадените" : `Предадени и прегледани (${done.length})`}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden className={cn("transition-transform duration-200", showDone && "rotate-180")}>
              <path d="M6 9l6 6 6-6" />
            </svg>
          </Button>
          {showDone && (
            <ul className="mt-3 space-y-2.5">
              {done.map((a) => (
                <AssignmentCard key={a.id} a={a} today={today} />
              ))}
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
