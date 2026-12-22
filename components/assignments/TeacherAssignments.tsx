"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useMemo, useState, type FormEvent } from "react";
import { ActionHint } from "@/components/ui/Affordance";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { PortalCard } from "@/components/portal/PortalCard";
import { tracksFor } from "@/data/curriculum";
import { ASSIGNMENT_STATUS, canAssignToGroup, courseIdForGroup, daysUntil, dueLabel } from "@/lib/assignments";
import { cn, formatBytes, formatDate, todayLocal, uid } from "@/lib/format";
import { uploadAssignmentFile, validateFile } from "@/lib/storage";
import { useStore } from "@/lib/store";
import type { Assignment, AssignmentAttachment, PortalGroup, Student } from "@/types";

// Учител: „Качи задача за следващия път“ (към ученик или към всички в групата)
// и компактен преглед на дадените задачи с броя предадени.

const DAY_INDEX: Record<string, number> = { Неделя: 0, Понеделник: 1, Вторник: 2, Сряда: 3, Четвъртък: 4, Петък: 5, Събота: 6 };

/** Дата на следващото занятие на групата (YYYY-MM-DD) — по подразбиране за краен срок. */
function nextSessionDate(group: PortalGroup): string {
  const now = new Date();
  let best: Date | null = null;
  for (const s of group.sessions) {
    const d = new Date(now);
    d.setDate(now.getDate() + (((DAY_INDEX[s.day] ?? 0) - now.getDay() + 7) % 7 || 7));
    if (!best || d < best) best = d;
  }
  const d = best ?? new Date(now.getTime() + 7 * 86_400_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function AssignDialog({ open, onClose, group, roster, onDone }: { open: boolean; onClose: () => void; group: PortalGroup; roster: Student[]; onDone: (msg: string) => void }) {
  const { user, dispatch, state } = useStore();
  const [target, setTarget] = useState("all");
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const topics = useMemo(() => {
    const fromTracks = tracksFor(group.grade).flatMap((t) => t.topics);
    const fromGrades = state.portal.grades.filter((g) => g.groupId === group.id).map((g) => g.topic);
    return Array.from(new Set([...fromGrades, ...fromTracks]));
  }, [group, state.portal.grades]);

  if (!user || !canAssignToGroup(user, group)) return null;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const title = String(fd.get("title") ?? "").trim();
    const topic = String(fd.get("topic") ?? "").trim();
    const dueDate = String(fd.get("due") ?? "");
    const instructions = String(fd.get("instructions") ?? "").trim();
    const link = String(fd.get("link") ?? "").trim();
    const note = String(fd.get("note") ?? "").trim();
    if (title.length < 3 || !topic || !dueDate || instructions.length < 10) return setErr("Попълнете заглавие, тема, краен срок и условие (поне 10 знака).");
    if (dueDate < todayLocal()) return setErr("Крайният срок не може да е в миналото.");
    if (link && !/^https?:\/\/\S+$/.test(link)) return setErr("Линкът трябва да започва с https://");
    const students = target === "all" ? roster : roster.filter((s) => s.id === target);
    if (!students.length) return setErr("Изберете ученик.");

    setBusy(true);
    setErr(null);
    try {
      const batchId = uid("b");
      const attachments: AssignmentAttachment[] = [];
      if (file) {
        const res = await uploadAssignmentFile(batchId, "material", file);
        attachments.push({
          id: uid("att"),
          kind: file.type.startsWith("image/") ? "image" : "pdf",
          label: file.name,
          file: res.path.startsWith("mock://") ? res.path : res.path,
          sizeBytes: file.size,
        });
      }
      if (link) attachments.push({ id: uid("att"), kind: "link", label: link.replace(/^https?:\/\//, "").slice(0, 60), url: link });
      if (note) attachments.push({ id: uid("att"), kind: "note", label: "Бележка", text: note });

      const now = new Date().toISOString();
      const items: Assignment[] = students.map((s) => ({
        id: uid("as"),
        batchId,
        studentId: s.id,
        courseId: courseIdForGroup(group),
        groupId: group.id,
        dueDate,
        topic,
        title,
        instructions,
        attachments,
        scope: target === "all" ? "course" : "individual",
        status: "assigned",
        createdAt: now,
        createdBy: user!.name,
      }));
      dispatch({ type: "assign", items });
      setFile(null);
      setTarget("all");
      onDone(target === "all" ? `Задачата е качена в профилите на ${items.length} ученици.` : `Задачата е качена в профила на ${students[0]!.name}.`);
      onClose();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Неуспешно качване.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Качи задача за следващия път" wide>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="За кого" htmlFor="as-target">
          <Select id="as-target" value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="all">Всички в групата ({roster.length})</option>
            {roster.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Краен срок" htmlFor="as-due" hint={`По подразбиране — следващото занятие (${group.name}).`}>
          <Input id="as-due" name="due" type="date" min={todayLocal()} defaultValue={nextSessionDate(group)} className="num" />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Заглавие" htmlFor="as-title">
            <Input id="as-title" name="title" placeholder="Напр. Домашна: неравенства — задачи 1–6" />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Тема" htmlFor="as-topic">
            <Input id="as-topic" name="topic" list="as-topics" autoComplete="off" />
          </Field>
          <datalist id="as-topics">
            {topics.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </div>
        <div className="sm:col-span-2">
          <Field label="Условие" htmlFor="as-ins">
            <Textarea id="as-ins" name="instructions" rows={4} placeholder="Какво точно да направят и как да го предадат." />
          </Field>
        </div>
        <Field label="Прикачен файл (PDF/снимка, по желание)" htmlFor="as-file" hint={file ? `${file.name} · ${formatBytes(file.size)}` : "До 10 MB."}>
          <input
            id="as-file"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              const v = f ? validateFile(f) : null;
              setErr(v);
              setFile(v ? null : f);
            }}
            className="block w-full text-sm text-ink-3 file:mr-3 file:min-h-10 file:rounded-full file:border-0 file:bg-lilac file:px-4 file:font-semibold file:text-violet-deep"
          />
        </Field>
        <Field label="Линк (по желание)" htmlFor="as-link">
          <Input id="as-link" name="link" type="url" placeholder="https://" />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Бележка към учениците (по желание)" htmlFor="as-note">
            <Input id="as-note" name="note" placeholder="Напр. Започнете с чертежа." />
          </Field>
        </div>
        {err && (
          <p role="alert" className="text-sm font-semibold text-danger sm:col-span-2">
            {err}
          </p>
        )}
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button type="submit" disabled={busy}>
            {busy ? "Качване…" : "Качи в профилите"}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Отказ
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** Задачите на групата, групирани по batchId, с брой предадени и бутон „Прегледано“. */
export function GroupAssignments({ group, roster }: { group: PortalGroup; roster: Student[] }) {
  const { state, dispatch } = useStore();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState<string | null>(null);
  const today = todayLocal();
  const names = useMemo(() => new Map(roster.map((s) => [s.id, s.name])), [roster]);

  const batches = useMemo(() => {
    const list = state.assignments.filter((a) => a.groupId === group.id);
    const by = new Map<string, Assignment[]>();
    for (const a of list) by.set(a.batchId, [...(by.get(a.batchId) ?? []), a]);
    return [...by.values()]
      .map((items) => ({ first: items[0]!, items, submitted: items.filter((i) => i.status !== "assigned").length }))
      .sort((a, b) => b.first.dueDate.localeCompare(a.first.dueDate));
  }, [state.assignments, group.id]);

  return (
    <PortalCard title="Задачи за следващия път">
      {batches.length === 0 ? (
        <p className="rounded-2xl p-5 text-ink-3 surface-flat">Още няма дадени задачи на тази група.</p>
      ) : (
        <ul className="space-y-2">
          {batches.map(({ first, items, submitted }) => {
            const isOpen = open === first.batchId;
            const d = daysUntil(first.dueDate, today);
            return (
              <li key={first.batchId} className={cn("rounded-2xl", isOpen ? "surface-raised" : "surface-flat")}>
                <button type="button" onClick={() => setOpen(isOpen ? null : first.batchId)} aria-expanded={isOpen} className="group card-action flex w-full flex-wrap items-center gap-3 rounded-2xl p-4 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">{first.title}</span>
                    <span className="num block text-sm text-ink-3">
                      срок {formatDate(first.dueDate)} · {d >= 0 ? dueLabel(d) : "срокът изтече"} · {first.scope === "course" ? "цялата група" : "лична"}
                    </span>
                  </span>
                  <span className="num rounded-full bg-card px-3 py-1 text-sm font-semibold text-ink ring-1 ring-ink/8">
                    {submitted}/{items.length} предадени
                  </span>
                  <ActionHint label="Ученици" open={isOpen} />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.ul
                      initial={reduce ? false : { height: 0 }}
                      animate={{ height: "auto" }}
                      exit={reduce ? { opacity: 0 } : { height: 0 }}
                      className="overflow-hidden border-t border-line"
                    >
                      {items.map((a) => (
                        <li key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                          <span className="min-w-0 flex-1 text-sm font-semibold text-ink">{names.get(a.studentId) ?? "Ученик"}</span>
                          {a.submission?.fileName && <span className="num max-w-[40%] truncate text-xs text-ink-3">{a.submission.fileName}</span>}
                          <Badge tone={ASSIGNMENT_STATUS[a.status].tone}>{ASSIGNMENT_STATUS[a.status].label}</Badge>
                          {a.status === "submitted" && (
                            <Button size="sm" variant="secondary" onClick={() => dispatch({ type: "assignmentStatus", id: a.id, status: "reviewed" })}>
                              Прегледано
                            </Button>
                          )}
                        </li>
                      ))}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      )}
      <p className={cn("mt-3 text-xs text-ink-3")}>Учениците виждат задачата в таба „За следващия път“ веднага след качването.</p>
    </PortalCard>
  );
}
