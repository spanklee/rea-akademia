"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PortalCard } from "@/components/portal/PortalCard";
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
        late ? "bg-[#fbe9ec] text-[#9a2a3e] ring-[#9a2a3e]/30" : soon ? "bg-[#fbecc4] text-[#5c4306] ring-[#5c4306]/25" : "bg-card text-ink ring-ink/8",
      )}
    >
      <span className="text-xl font-bold leading-none">{Number(due.slice(8, 10))}</span>
      <span className="mt-1 text-[11px] font-semibold">{formatDate(due).split(" ")[1]}</span>
    </div>
  );
}

function AssignmentCard({ a, today, defaultOpen = false }: { a: Assignment; today: string; defaultOpen?: boolean }) {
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
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Неуспешно качване.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="rounded-2xl bg-paper ring-1 ring-ink/8">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-start gap-4 p-4 text-left">
        <DueBlock due={a.dueDate} today={today} status={a.status} />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug text-ink">{a.title}</span>
          <span className="mt-0.5 block text-sm text-ink-3">{a.topic}</span>
          <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
            <Badge tone={st.tone}>{st.label}</Badge>
            {a.status === "assigned" && <span className={cn("num font-semibold", d < 0 ? "text-danger" : "text-ink-3")}>{dueLabel(d)}</span>}
            <span>{a.scope === "individual" ? "Лична задача" : "За целия курс"}</span>
          </span>
        </span>
        <span className={cn("mt-1 text-ink-3 transition-transform", open && "rotate-180")} aria-hidden>
          ▾
        </span>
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

export function NextTimePanel({ studentId, readOnly }: { studentId: string; readOnly?: boolean }) {
  const { state, user } = useStore();
  const today = todayLocal();
  const { open, done } = useMemo(() => assignmentsForStudent(state.assignments, user, studentId, state.portal), [state.assignments, user, studentId, state.portal]);
  const [showDone, setShowDone] = useState(false);

  return (
    <PortalCard title="За следващия път" action={readOnly ? <Badge tone="gray">Само за преглед</Badge> : undefined}>
      {open.length === 0 ? (
        <p className="rounded-2xl bg-paper p-5 text-[15px] text-ink-3">Няма задачи за следващия път. Новите задачи от преподавателя ще се появят тук.</p>
      ) : (
        <ul className="space-y-2.5">
          {open.map((a, i) => (
            <AssignmentCard key={a.id} a={a} today={today} defaultOpen={i === 0} />
          ))}
        </ul>
      )}

      {done.length > 0 && (
        <div className="mt-5">
          <button type="button" onClick={() => setShowDone((v) => !v)} aria-expanded={showDone} className="text-sm font-semibold text-violet-deep underline">
            {showDone ? "Скрий предадените" : `Предадени и прегледани (${done.length})`}
          </button>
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
