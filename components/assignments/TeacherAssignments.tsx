"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useMemo, useState, type FormEvent } from "react";
import { ActionHint } from "@/components/ui/Affordance";
import { EmptyState } from "@/components/ui/NotebookArt";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { PortalCard } from "@/components/portal/PortalCard";
import { tracksFor } from "@/data/curriculum";
import { ASSIGNMENT_STATUS, canAssignToGroup, courseIdForGroup, daysUntil, dueLabel } from "@/lib/assignments";
import { portalNow, portalToday } from "@/lib/demoClock";
import { ERROR_TAG_IDS, ERROR_TAGS } from "@/lib/errorTags";
import { cn, formatBytes, formatDate, uid } from "@/lib/format";
import { uploadAssignmentFile, validateFile } from "@/lib/storage";
import { useStore } from "@/lib/store";
import type { Assignment, AssignmentAttachment, ErrorTag, PortalGroup, Student } from "@/types";

// Учител: „Качи задача за следващия път“ (към ученик или към всички в групата)
// и компактен преглед на дадените задачи с броя предадени.

const DAY_INDEX: Record<string, number> = { Неделя: 0, Понеделник: 1, Вторник: 2, Сряда: 3, Четвъртък: 4, Петък: 5, Събота: 6 };

/** Дата на следващото занятие на групата (YYYY-MM-DD) — по подразбиране за краен срок. */
function nextSessionDate(group: PortalGroup): string {
  const now = portalNow();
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
    if (dueDate < portalToday()) return setErr("Крайният срок не може да е в миналото.");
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
          <Input id="as-due" name="due" type="date" min={portalToday()} defaultValue={nextSessionDate(group)} className="num" />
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

/** Ред за един ученик: преглед с тагове за тип грешка (1 клик) или насока при „Заседнах тук“. */
function StudentRow({ a, name }: { a: Assignment; name: string }) {
  const { dispatch } = useStore();
  const reduce = useReducedMotion();
  const [tags, setTags] = useState<ErrorTag[]>(a.errorTags ?? []);
  const [comment, setComment] = useState("");
  const [guidance, setGuidance] = useState("");
  const st = ASSIGNMENT_STATUS[a.status];

  return (
    <li className="space-y-2.5 px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="min-w-0 flex-1 text-sm font-semibold text-ink">{name}</span>
        {a.submission?.fileName && <span className="num max-w-[40%] truncate text-xs text-ink-3">{a.submission.fileName}</span>}
        <Badge tone={st.tone}>{st.label}</Badge>
      </div>

      {a.status === "reviewed" && a.errorTags?.length ? (
        <ul className="flex flex-wrap gap-1.5" aria-label="Маркирани грешки">
          {a.errorTags.map((t) => (
            <li key={t} className="chip rounded-full bg-overdue-soft px-2.5 py-0.5 text-xs font-semibold text-overdue-ink">
              {ERROR_TAGS[t].label}
            </li>
          ))}
        </ul>
      ) : null}

      {a.guidance && a.status === "assigned" && (
        <p className="rounded-xl bg-mint-soft px-3 py-2 text-sm text-ink">
          <span className="font-semibold">Изпратена насока: </span>
          {a.guidance}
        </p>
      )}

      {a.status === "submitted" && (
        <div className="space-y-2 rounded-xl bg-paper p-3 ring-1 ring-ink/8">
          <p className="text-xs font-semibold text-ink-3">Тип грешка (по желание) — 1 клик:</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Типове грешки за ${name}`}>
            {ERROR_TAG_IDS.map((t) => {
              const on = tags.includes(t);
              return (
                <motion.button
                  key={t}
                  type="button"
                  aria-pressed={on}
                  title={ERROR_TAGS[t].hint}
                  whileTap={reduce ? undefined : { scale: 0.92 }}
                  onClick={() => setTags((x) => (on ? x.filter((y) => y !== t) : [...x, t]))}
                  className={cn(
                    "min-h-8 rounded-full px-3 text-xs font-semibold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)",
                    on ? "bg-overdue-soft text-overdue-ink ring-[1.5px] ring-overdue-ink/50" : "bg-card text-ink-3 ring-1 ring-ink/12 hover:text-ink hover:ring-violet/40",
                  )}
                >
                  {on ? "✓ " : "+ "}
                  {ERROR_TAGS[t].label}
                </motion.button>
              );
            })}
          </div>
          <label className="sr-only" htmlFor={`rc-${a.id}`}>
            Коментар към {name}
          </label>
          <input
            id={`rc-${a.id}`}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Кратък коментар (по желание)"
            className="min-h-9 w-full rounded-full bg-card px-4 text-sm ring-1 ring-ink/12 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)"
          />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant={tags.length ? "primary" : "success"} onClick={() => dispatch({ type: "assignmentStatus", id: a.id, status: "reviewed", errorTags: tags, teacherComment: comment.trim() || undefined })}>
              {tags.length ? `Прегледано · ${tags.length} ${tags.length === 1 ? "таг" : "тага"}` : "Прегледано · без грешки"}
            </Button>
          </div>
        </div>
      )}

      {a.status === "stuck" && (
        <div className="pattern-ruled space-y-2 rounded-xl bg-paper p-3 ring-1 ring-violet/25">
          <p className="text-xs font-semibold text-ink-3">Заседнал/а е тук:</p>
          <p className="font-serif text-[15px] italic text-ink">„{a.stuckNote}“</p>
          <label className="sr-only" htmlFor={`gd-${a.id}`}>
            Насока към {name}
          </label>
          <textarea
            id={`gd-${a.id}`}
            value={guidance}
            onChange={(e) => setGuidance(e.target.value)}
            rows={2}
            maxLength={400}
            placeholder="Насока с въпрос, без готово решение: „Кой ъгъл лежи между двете равни страни?“"
            className="w-full rounded-xl bg-card p-2.5 text-sm ring-1 ring-ink/12 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)"
          />
          <Button size="sm" disabled={guidance.trim().length < 5} onClick={() => dispatch({ type: "assignmentStatus", id: a.id, status: "assigned", guidance: guidance.trim() })}>
            Изпрати насока
          </Button>
        </div>
      )}
    </li>
  );
}

/** Анимирана лента „X/Y предадени“. */
function SubmitProgress({ submitted, total, stuck }: { submitted: number; total: number; stuck: number }) {
  const reduce = useReducedMotion();
  const pct = total ? Math.round((submitted / total) * 100) : 0;
  return (
    <span className="flex w-40 flex-col gap-1">
      <span className="num flex items-baseline justify-between text-xs font-semibold text-ink">
        <span>
          {submitted}/{total} предадени
        </span>
        {stuck > 0 && <span className="text-info-ink">{stuck} заседнали</span>}
      </span>
      <span className="h-2 overflow-hidden rounded-full bg-lilac" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={submitted} aria-label="Предадени">
        <motion.span
          data-print-bar=""
          className="block h-full rounded-full bg-ok"
          style={{ "--final-w": `${pct}%` } as React.CSSProperties}
          initial={reduce ? false : { width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ type: "spring", stiffness: 90, damping: 18 }}
        />
      </span>
    </span>
  );
}

/** Задачите на групата, групирани по batchId, с анимиран прогрес, преглед с тагове и насоки. */
export function GroupAssignments({ group, roster }: { group: PortalGroup; roster: Student[] }) {
  const { state } = useStore();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState<string | null>(null);
  const today = portalToday();
  const names = useMemo(() => new Map(roster.map((s) => [s.id, s.name])), [roster]);

  const batches = useMemo(() => {
    const list = state.assignments.filter((a) => a.groupId === group.id);
    const by = new Map<string, Assignment[]>();
    for (const a of list) by.set(a.batchId, [...(by.get(a.batchId) ?? []), a]);
    return [...by.values()]
      .map((items) => ({
        first: items[0]!,
        items,
        submitted: items.filter((i) => i.status === "submitted" || i.status === "reviewed").length,
        stuck: items.filter((i) => i.status === "stuck").length,
        toReview: items.filter((i) => i.status === "submitted").length,
      }))
      .sort((a, b) => b.stuck + b.toReview - (a.stuck + a.toReview) || b.first.dueDate.localeCompare(a.first.dueDate));
  }, [state.assignments, group.id]);

  return (
    <PortalCard title="Задачи за следващия път">
      {batches.length === 0 ? (
        <EmptyState art="geometry" title="Още няма дадени задачи">
          Качете задача с бутона „Качи задача за следващия път“ — учениците я виждат веднага.
        </EmptyState>
      ) : (
        <ul className="space-y-2">
          {batches.map(({ first, items, submitted, stuck, toReview }) => {
            const isOpen = open === first.batchId;
            const d = daysUntil(first.dueDate, today);
            return (
              <li key={first.batchId} className={cn("rounded-2xl", isOpen ? "surface-raised" : "surface-flat")}>
                <button type="button" onClick={() => setOpen(isOpen ? null : first.batchId)} aria-expanded={isOpen} className="group card-action flex w-full flex-wrap items-center gap-4 rounded-2xl p-4 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">{first.title}</span>
                    <span className="num block text-sm text-ink-3">
                      срок {formatDate(first.dueDate)} · {submitted === items.length ? "всички предадоха" : d >= 0 ? dueLabel(d) : "срокът изтече"} · {first.scope === "course" ? "цялата група" : "лична"}
                    </span>
                    {(toReview > 0 || stuck > 0) && (
                      <span className="mt-1.5 flex flex-wrap gap-1.5">
                        {toReview > 0 && <Badge tone="violet">{toReview} за преглед</Badge>}
                        {stuck > 0 && <Badge tone="gray">{stuck} чакат насока</Badge>}
                      </span>
                    )}
                  </span>
                  <SubmitProgress submitted={submitted} total={items.length} stuck={stuck} />
                  <ActionHint label="Ученици" open={isOpen} />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.ul
                      initial={reduce ? false : { height: 0 }}
                      animate={{ height: "auto" }}
                      exit={reduce ? { opacity: 0 } : { height: 0 }}
                      className="divide-y divide-line overflow-hidden border-t border-line"
                    >
                      {items.map((a) => (
                        <StudentRow key={a.id} a={a} name={names.get(a.studentId) ?? "Ученик"} />
                      ))}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-3 text-xs text-ink-3">Учениците виждат задачата, таговете за грешки и насоките в таба „За следващия път“ веднага.</p>
    </PortalCard>
  );
}
