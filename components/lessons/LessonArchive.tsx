"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { TabPills } from "@/components/ui/TabPills";
import { cn, formatDate } from "@/lib/format";
import { canAccessCourseLessons, courseTitle, LESSON_STATUS, lessonsForCourse, lockedCourses } from "@/lib/lessons";
import { useStore } from "@/lib/store";
import type { Lesson } from "@/types";
import { PortalCard } from "@/components/portal/PortalCard";
import { MaterialsPanel } from "./MaterialsPanel";
import { VideoStage } from "./VideoStage";

// „Архив на уроците“ — хронологичен списък (най-новите отгоре), филтър по тема,
// изглед на урок с табове „Видео запис / Материали и записки“ и заключени карти за чужди курсове.

type ViewTab = "video" | "materials";

function LockIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function LessonCard({ l, onOpen }: { l: Lesson; onOpen: () => void }) {
  const st = LESSON_STATUS[l.status];
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          "group flex w-full items-start gap-4 rounded-2xl p-4 text-left ring-1 transition-[box-shadow,background-color]",
          l.status === "live" ? "bg-card shadow-soft ring-[#ff5a6e]/40" : "bg-paper ring-ink/8 hover:bg-card hover:shadow-soft",
        )}
      >
        <time dateTime={l.date} className="num grid w-14 shrink-0 place-items-center rounded-xl bg-card py-2 text-center ring-1 ring-ink/8">
          <span className="text-lg font-bold leading-none text-ink">{Number(l.date.slice(8, 10))}</span>
          <span className="mt-1 text-[11px] font-semibold text-ink-3">{formatDate(l.date).split(" ")[1]}</span>
        </time>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug text-ink group-hover:text-violet-deep">{l.title}</span>
          <span className="mt-0.5 block text-sm text-ink-3">{l.topic}</span>
          <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <Badge tone={st.tone}>
              {l.status === "live" && <span className="size-1.5 animate-pulse rounded-full bg-current" aria-hidden />}
              {st.label}
            </Badge>
            <span className="inline-flex items-center gap-1 text-xs text-ink-3">
              <LockIcon />
              Достъпно само за записаните в курса
            </span>
          </span>
        </span>
        <span className="mt-1 text-ink-3 transition-transform group-hover:translate-x-0.5" aria-hidden>
          →
        </span>
      </button>
    </li>
  );
}

export function LessonArchive({ courseIds, groupCodes, title = "Архив на уроците" }: { courseIds: string[]; groupCodes?: string[]; title?: string }) {
  const { user, state } = useStore();
  const reduce = useReducedMotion();
  const [topic, setTopic] = useState("всички");
  const [openId, setOpenId] = useState<string | null>(null);
  const [tab, setTab] = useState<ViewTab>("video");

  // Двойна проверка: показваме само курсове, до които потребителят реално има достъп.
  const allowed = useMemo(() => courseIds.filter((id) => canAccessCourseLessons(user, id, state.portal)), [courseIds, user, state.portal]);
  const lessons = useMemo(() => allowed.flatMap((id) => lessonsForCourse(id, groupCodes)).sort((a, b) => (b.date + b.startTime).localeCompare(a.date + a.startTime)), [allowed, groupCodes]);
  const topics = useMemo(() => Array.from(new Set(lessons.map((l) => l.topic))), [lessons]);
  const shown = topic === "всички" ? lessons : lessons.filter((l) => l.topic === topic);
  const locked = useMemo(() => (user && user.role !== "admin" ? lockedCourses(user, state.portal) : []), [user, state.portal]);
  const open = lessons.find((l) => l.id === openId) ?? null;

  function openLesson(l: Lesson) {
    setTab(l.status === "processing" ? "materials" : "video");
    setOpenId(l.id);
  }

  return (
    <PortalCard
      title={title}
      action={
        topics.length > 1 ? (
          <label className="flex items-center gap-2 text-sm text-ink-3">
            <span>Тема</span>
            <select value={topic} onChange={(e) => setTopic(e.target.value)} className="min-h-10 max-w-[60vw] rounded-full bg-paper px-3 text-sm font-semibold text-ink ring-1 ring-ink/12">
              <option value="всички">Всички теми</option>
              {topics.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
        ) : undefined
      }
    >
      {allowed.length === 0 ? (
        <p className="rounded-2xl bg-paper p-5 text-[15px] text-ink-3">
          {user?.role === "teacher" || user?.role === "admin"
            ? "Тази група още няма архив на уроците."
            : "Все още не сте записани в курс с архив на уроците. Уроците ще се появят тук след записването."}
        </p>
      ) : (
        <>
          <p className="mb-4 text-sm text-ink-3">
            {allowed.map(courseTitle).join(" · ")} · <span className="num">{lessons.length}</span> урока
          </p>
          <ul className="space-y-2.5">
            {shown.map((l) => (
              <LessonCard key={l.id} l={l} onOpen={() => openLesson(l)} />
            ))}
          </ul>
        </>
      )}

      {locked.length > 0 && (
        <div className="mt-6">
          <p className="mb-2 text-sm font-semibold text-ink-3">Други курсове</p>
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {locked.map((c) => (
              <li key={c.courseId} className="flex items-center gap-3 rounded-2xl border border-dashed border-ink/20 bg-paper p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lilac text-ink-3">
                  <LockIcon />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-ink">{c.title}</span>
                  <span className="num block text-xs text-ink-3">{c.count} урока · достъпни само за записаните в курса</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Modal open={!!open} onClose={() => setOpenId(null)} title={open?.title ?? ""} size="xl">
        {open && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="num text-sm text-ink-3">
                {formatDate(open.date)} · {open.startTime} · {open.topic} · {open.teacher}
              </p>
              <TabPills
                size="sm"
                label="Изглед на урока"
                value={tab}
                onChange={setTab}
                items={[
                  { id: "video" as ViewTab, label: open.status === "live" ? "Гледай на живо" : "Видео запис" },
                  { id: "materials" as ViewTab, label: "Материали и записки" },
                ]}
              />
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={tab}
                initial={reduce ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                {tab === "video" ? <VideoStage lesson={open} onShowMaterials={() => setTab("materials")} /> : <MaterialsPanel lesson={open} />}
              </motion.div>
            </AnimatePresence>
          </div>
        )}
      </Modal>
    </PortalCard>
  );
}
