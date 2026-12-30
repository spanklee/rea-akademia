"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { ActionHint, LockIcon } from "@/components/ui/Affordance";
import { CalendarButton } from "@/components/ui/CalendarButton";
import { Modal } from "@/components/ui/Modal";
import { CardArt, EmptyState } from "@/components/ui/NotebookArt";
import { matches, SearchField } from "@/components/ui/SearchField";
import { TabPills } from "@/components/ui/TabPills";
import { portalNow, portalToday } from "@/lib/demoClock";
import { cn, formatDate } from "@/lib/format";
import { groupScheduleEvents, lessonEvent } from "@/lib/ics";
import { canAccessCourseLessons, courseTitle, LESSON_STATUS, lessonsForCourse, lockedCourses } from "@/lib/lessons";
import { useStore } from "@/lib/store";
import type { Lesson } from "@/types";
import { PortalCard } from "@/components/portal/PortalCard";
import { MaterialsPanel } from "./MaterialsPanel";
import { VideoStage } from "./VideoStage";

// „Архив на уроците“ — хронологичен списък (най-новите отгоре), филтър по тема,
// изглед на урок с табове „Видео запис / Материали и записки“ и заключени карти за чужди курсове.

type ViewTab = "video" | "materials";


function LessonCard({ l, onOpen }: { l: Lesson; onOpen: () => void }) {
  const st = LESSON_STATUS[l.status];
  const reduce = useReducedMotion();
  return (
    <motion.li layout={reduce ? false : "position"} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          "group card-action relative flex w-full items-start gap-4 overflow-hidden rounded-2xl p-4 text-left",
          l.status === "live" ? "surface-raised ring-2 ring-live/45" : "surface-flat hover:bg-card",
        )}
      >
        {l.status === "live" && <CardArt kind="axes" tone="lime" className="opacity-80" />}
        <time dateTime={l.date} className="num relative grid w-14 shrink-0 place-items-center rounded-xl bg-card py-2 text-center ring-1 ring-ink/8">
          <span className="text-lg font-bold leading-none text-ink">{Number(l.date.slice(8, 10))}</span>
          <span className="mt-1 text-[11px] font-semibold text-ink-3">{formatDate(l.date).split(" ")[1]}</span>
        </time>
        <span className="relative min-w-0 flex-1">
          <span className="block font-semibold leading-snug text-ink group-hover:text-violet-deep">{l.title}</span>
          <span className="mt-0.5 block text-sm text-ink-3">{l.topic}</span>
          <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <Badge tone={st.tone}>
              {l.status === "live" && <span className="size-1.5 animate-pulse rounded-full bg-current" aria-hidden />}
              {st.label}
            </Badge>
            <span className="inline-flex items-center gap-1 text-xs text-ink-3">
              <LockIcon size={14} />
              Достъпно само за записаните в курса
            </span>
          </span>
        </span>
        <ActionHint kind="open" label={l.status === "live" ? "Влез в часа" : "Отвори"} className={cn("relative mt-0.5", l.status === "live" && "bg-live text-on-live group-hover:bg-live group-hover:text-on-live")} />
      </button>
    </motion.li>
  );
}

export function LessonArchive({ courseIds, groupCodes, title = "Архив на уроците" }: { courseIds: string[]; groupCodes?: string[]; title?: string }) {
  const { user, state } = useStore();
  const reduce = useReducedMotion();
  const [topic, setTopic] = useState("всички");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [tab, setTab] = useState<ViewTab>("video");

  // Двойна проверка: показваме само курсове, до които потребителят реално има достъп.
  const allowed = useMemo(() => courseIds.filter((id) => canAccessCourseLessons(user, id, state.portal)), [courseIds, user, state.portal]);
  const lessons = useMemo(() => allowed.flatMap((id) => lessonsForCourse(id, groupCodes)).sort((a, b) => (b.date + b.startTime).localeCompare(a.date + a.startTime)), [allowed, groupCodes]);
  const topics = useMemo(() => Array.from(new Set(lessons.map((l) => l.topic))), [lessons]);
  const shown = (topic === "всички" ? lessons : lessons.filter((l) => l.topic === topic)).filter((l) => matches(q, l.title, l.topic, l.summary, ...l.notes));
  const today = portalToday();
  const myGroups = useMemo(() => state.portal.groups.filter((g) => groupCodes?.includes(g.courseCode) ?? false), [state.portal.groups, groupCodes]);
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
        allowed.length > 0 ? (
          <CalendarButton
            label="Предстоящи в календар"
            fileName="rea-uroci.ics"
            events={() => [
              ...lessons.filter((l) => l.date >= today && l.status === "live").map(lessonEvent),
              ...myGroups.flatMap((g) => groupScheduleEvents(g, portalNow())),
            ]}
          />
        ) : undefined
      }
    >
      {allowed.length === 0 ? (
        <EmptyState art="geometry" title={user?.role === "teacher" || user?.role === "admin" ? "Още няма архив" : "Архивът ще се появи след записването"}>
          {user?.role === "teacher" || user?.role === "admin"
            ? "Тази група още няма архив на уроците."
            : "Все още не сте записани в курс с архив на уроците. Уроците ще се появят тук след записването."}
        </EmptyState>
      ) : (
        <>
          <p className="mb-3 text-sm text-ink-3">
            {allowed.map(courseTitle).join(" · ")} · <span className="num">{lessons.length}</span> урока
          </p>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <SearchField value={q} onChange={setQ} label="Търсене в уроците" placeholder="Търси урок, тема или записка…" className="min-w-52 flex-1 sm:max-w-sm" />
            {topics.length > 1 && (
              <label className="flex items-center gap-2 text-sm text-ink-3">
                <span>Тема</span>
                <select value={topic} onChange={(e) => setTopic(e.target.value)} className="min-h-10 max-w-[60vw] rounded-full bg-card px-3 text-sm font-semibold text-ink ring-1 ring-ink/12">
                  <option value="всички">Всички теми</option>
                  {topics.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          {shown.length === 0 ? (
            <EmptyState art="marginalia" title="Няма урок с това търсене">
              Опитай с тема („триъгълници“) или дума от записките.
            </EmptyState>
          ) : (
            <ul className="space-y-2.5">
              <AnimatePresence initial={false} mode="popLayout">
                {shown.map((l) => (
                  <LessonCard key={l.id} l={l} onOpen={() => openLesson(l)} />
                ))}
              </AnimatePresence>
            </ul>
          )}
        </>
      )}

      {locked.length > 0 && (
        <div className="mt-6">
          <p className="mb-2 text-sm font-semibold text-ink-3">Други курсове</p>
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {locked.map((c) => (
              <li key={c.courseId} className="flex items-center gap-3 rounded-2xl border border-dashed border-ink/20 bg-paper p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lilac text-ink-3">
                  <LockIcon size={14} />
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
