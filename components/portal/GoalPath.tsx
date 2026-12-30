"use client";

import { portalNow } from "@/lib/demoClock";
import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import { TabPills } from "@/components/ui/TabPills";
import { tracksFor } from "@/data/curriculum";
import { cn, formatDate } from "@/lib/format";
import type { GradeRecord, PortalGroup, Student, TeacherNote } from "@/types";
import { PortalCard } from "./PortalCard";

// „Път към целта“: напредък по теми за избрана пътека + „Фокус за седмицата“.
// Усвояване на тема = средна оценка по темата, преведена в % (2 → 0 %, 6 → 100 %).

const DAY_INDEX: Record<string, number> = { Неделя: 0, Понеделник: 1, Вторник: 2, Сряда: 3, Четвъртък: 4, Петък: 5, Събота: 6 };

function nextSession(groups: PortalGroup[]): { date: Date; label: string } | null {
  const now = portalNow();
  let best: { date: Date; label: string } | null = null;
  for (const g of groups)
    for (const s of g.sessions) {
      const d = new Date(now);
      const [h, m] = s.from.split(":").map(Number);
      const diff = ((DAY_INDEX[s.day] ?? 0) - now.getDay() + 7) % 7;
      d.setDate(now.getDate() + diff);
      d.setHours(h ?? 0, m ?? 0, 0, 0);
      if (d < now) d.setDate(d.getDate() + 7);
      if (!best || d < best.date) best = { date: d, label: `${s.day}, ${s.from}–${s.to} · ${g.name}` };
    }
  return best;
}

export function GoalPath({ student, grades, notes, groups }: { student: Student; grades: GradeRecord[]; notes: TeacherNote[]; groups: PortalGroup[] }) {
  const tracks = useMemo(() => tracksFor(student.grade), [student.grade]);
  const [trackId, setTrackId] = useState(tracks[0]!.id);
  const track = tracks.find((t) => t.id === trackId) ?? tracks[0]!;

  const topics = useMemo(
    () =>
      track.topics.map((name) => {
        const gs = grades.filter((g) => g.topic === name);
        const avg = gs.length ? gs.reduce((s, g) => s + g.value, 0) / gs.length : null;
        return { name, count: gs.length, avg, pct: avg == null ? null : Math.round(((avg - 2) / 4) * 100) };
      }),
    [track, grades],
  );
  const covered = topics.filter((t) => t.pct != null);
  const mastery = covered.length ? Math.round(covered.reduce((s, t) => s + (t.pct ?? 0), 0) / covered.length) : null;
  const progress = Math.round((covered.length / topics.length) * (mastery ?? 0));

  const weakest = [...covered].sort((a, b) => (a.pct ?? 0) - (b.pct ?? 0))[0];
  const nextUp = topics.find((t) => t.pct == null);
  const lastNote = notes[0];
  const session = nextSession(groups);

  return (
    <div className="grid gap-6 xl:grid-cols-[1.35fr_.65fr]">
      <PortalCard
        title="Път към целта"
        className="print-avoid-break"
        action={<TabPills size="sm" label="Учебна пътека" value={trackId} onChange={setTrackId} items={tracks.map((t) => ({ id: t.id, label: t.label }))} className="no-print" />}
      >
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-ink-3">{track.goal}</p>
            <p className="mt-1 text-[15px] text-ink">
              Покрити теми: <span className="num font-bold">{covered.length}</span> от <span className="num font-bold">{topics.length}</span>
              {mastery != null && (
                <>
                  {" "}· средно усвояване <span className="num font-bold">{mastery}%</span>
                </>
              )}
            </p>
          </div>
          {/* Общ напредък — кръгов индикатор */}
          <div className="relative size-20" role="img" aria-label={`Общ напредък по пътеката: ${progress}%`}>
            <svg viewBox="0 0 80 80" className="size-20 -rotate-90">
              <circle cx="40" cy="40" r="32" fill="none" stroke="var(--color-lilac)" strokeWidth="9" />
              <motion.circle
                cx="40"
                cy="40"
                r="32"
                fill="none"
                stroke="var(--color-violet)"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 32}
                data-print-ring=""
                style={{ "--final-offset": `${2 * Math.PI * 32 * (1 - progress / 100)}px` } as React.CSSProperties}
                initial={{ strokeDashoffset: 2 * Math.PI * 32 }}
                whileInView={{ strokeDashoffset: 2 * Math.PI * 32 * (1 - progress / 100) }}
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 1, ease: [0.2, 0.7, 0.2, 1] }}
              />
            </svg>
            <span className="num absolute inset-0 grid place-items-center text-lg font-bold text-ink">{progress}%</span>
          </div>
        </div>

        <ul className="grid gap-x-8 gap-y-3 md:grid-cols-2">
          {topics.map((t, i) => (
            <li key={t.name}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className={cn("font-semibold", t.pct == null ? "text-ink-3" : "text-ink")}>{t.name}</span>
                <span className="num shrink-0 text-ink-3">
                  {t.pct == null ? "предстои" : `${t.pct}% · ${t.count} оц.`}
                </span>
              </div>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-lilac" role="progressbar" aria-label={t.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={t.pct ?? 0}>
                <motion.div
                  className={cn("h-full rounded-full", (t.pct ?? 0) >= 75 ? "bg-ok" : (t.pct ?? 0) >= 50 ? "bg-violet" : "bg-soon")}
                  data-print-bar=""
                  style={{ "--final-w": `${t.pct ?? 0}%` } as React.CSSProperties}
                  initial={{ width: 0 }}
                  whileInView={{ width: `${t.pct ?? 0}%` }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.8, delay: i * 0.04, ease: [0.2, 0.7, 0.2, 1] }}
                />
              </div>
            </li>
          ))}
        </ul>
      </PortalCard>

      <PortalCard title="Фокус за седмицата" className="print-avoid-break bg-lime-soft">
        <div className="space-y-4">
          {weakest ? (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-3">Упражни</p>
              <p className="mt-1 text-lg font-bold text-ink">{weakest.name}</p>
              <p className="num text-sm text-ink-3">Най-ниско усвояване засега: {weakest.pct}%</p>
            </div>
          ) : (
            <p className="text-[15px] text-ink">Още няма оценки по темите — фокусът ще се появи след първите проверки.</p>
          )}
          {nextUp && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-3">Предстои</p>
              <p className="mt-1 font-semibold text-ink">{nextUp.name}</p>
            </div>
          )}
          {lastNote && (
            <div className="rounded-2xl bg-card p-3.5 ring-1 ring-ink/8">
              <p className="text-xs font-semibold text-ink-3">Напътствие от {lastNote.teacher} · {formatDate(lastNote.date)}</p>
              <p className="mt-1 text-[15px] leading-relaxed text-ink">{lastNote.recommendation}</p>
            </div>
          )}
          {session && (
            <p className="text-sm text-ink">
              <span className="font-semibold">Следващо занятие:</span> <span className="num">{session.label}</span>
            </p>
          )}
        </div>
      </PortalCard>
    </div>
  );
}
