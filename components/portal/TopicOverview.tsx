"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import { TabPills } from "@/components/ui/TabPills";
import { cn, formatDate } from "@/lib/format";
import type { GradeRecord, Student } from "@/types";
import { PortalCard } from "./PortalCard";

// „Преглед по тема“: домашни, контролни и текущи оценки на групата, групирани по тема.
// Учителят вижда наведнъж коя тема „куца“ и кои ученици имат нужда от повторение.

type Kind = "всички" | GradeRecord["kind"];
type Sort = "слаби" | "нови";

function tone(avg: number) {
  return avg >= 5 ? "bg-[#e3f2e9] text-[#24603c]" : avg >= 4 ? "bg-[#e4e2fa] text-[#34357a]" : "bg-[#fbecc4] text-[#5c4306]";
}

export function TopicOverview({ grades, roster }: { grades: GradeRecord[]; roster: Student[] }) {
  const [kind, setKind] = useState<Kind>("всички");
  const [topic, setTopic] = useState("всички");
  const [sort, setSort] = useState<Sort>("слаби");
  const [open, setOpen] = useState<string | null>(null);

  const names = useMemo(() => new Map(roster.map((s) => [s.id, s.name])), [roster]);
  const allTopics = useMemo(() => Array.from(new Set(grades.map((g) => g.topic))).sort((a, b) => a.localeCompare(b, "bg")), [grades]);

  const groups = useMemo(() => {
    const filtered = grades.filter((g) => (kind === "всички" || g.kind === kind) && (topic === "всички" || g.topic === topic));
    const by = new Map<string, GradeRecord[]>();
    for (const g of filtered) by.set(g.topic, [...(by.get(g.topic) ?? []), g]);
    const rows = [...by].map(([name, list]) => {
      const avg = list.reduce((s, g) => s + g.value, 0) / list.length;
      const last = list.reduce((m, g) => (g.date > m ? g.date : m), "");
      const low = list.filter((g) => g.value <= 3).length;
      return { name, list: [...list].sort((a, b) => b.date.localeCompare(a.date)), avg, last, low };
    });
    return rows.sort((a, b) => (sort === "слаби" ? a.avg - b.avg : b.last.localeCompare(a.last)));
  }, [grades, kind, topic, sort]);

  return (
    <PortalCard title="Преглед по тема">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <TabPills
          size="sm"
          label="Вид работа"
          value={kind}
          onChange={setKind}
          items={(["всички", "домашна", "контролна", "текуща"] as Kind[]).map((k) => ({ id: k, label: <span className="capitalize">{k === "всички" ? "Всички" : k === "домашна" ? "Домашни" : k === "контролна" ? "Контролни" : "Текущи"}</span> }))}
        />
        <label className="flex items-center gap-2 text-sm text-ink-3">
          <span>Тема</span>
          <select value={topic} onChange={(e) => setTopic(e.target.value)} className="min-h-10 rounded-full bg-paper px-3 text-sm font-semibold text-ink ring-1 ring-ink/12">
            <option value="всички">Всички теми</option>
            {allTopics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm text-ink-3">
          <span>Подреди</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="min-h-10 rounded-full bg-paper px-3 text-sm font-semibold text-ink ring-1 ring-ink/12">
            <option value="слаби">Най-слаби първо</option>
            <option value="нови">Най-нови първо</option>
          </select>
        </label>
      </div>

      {groups.length === 0 ? (
        <p className="rounded-2xl bg-paper p-5 text-ink-3">Няма записи за избраните филтри.</p>
      ) : (
        <motion.ul layout className="space-y-2">
          {groups.map((g) => {
            const isOpen = open === g.name;
            return (
              <motion.li layout key={g.name} className="overflow-hidden rounded-2xl bg-paper ring-1 ring-ink/8">
                <button type="button" onClick={() => setOpen(isOpen ? null : g.name)} aria-expanded={isOpen} className="flex w-full flex-wrap items-center gap-3 p-4 text-left">
                  <span className={cn("num grid h-10 min-w-14 place-items-center rounded-xl px-2 text-base font-bold", tone(g.avg))}>{g.avg.toFixed(2)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">{g.name}</span>
                    <span className="num block text-sm text-ink-3">
                      {g.list.length} оценки · последна {formatDate(g.last)}
                      {g.low > 0 && <span className="font-semibold text-[#9a5a06]"> · {g.low} за повторение</span>}
                    </span>
                  </span>
                  <span className={cn("text-ink-3 transition-transform", isOpen && "rotate-180")} aria-hidden>
                    ▾
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
                      <ul className="grid gap-2 border-t border-line p-4 sm:grid-cols-2">
                        {g.list.map((r) => (
                          <li key={r.id} className="flex items-center gap-3 rounded-xl bg-card p-2.5 ring-1 ring-ink/8">
                            <span className={cn("num grid size-9 place-items-center rounded-lg font-bold", tone(r.value))}>{r.value}</span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold text-ink">{names.get(r.studentId) ?? "Ученик"}</span>
                              <span className="num block text-xs capitalize text-ink-3">
                                {r.kind} · {formatDate(r.date)}
                              </span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.li>
            );
          })}
        </motion.ul>
      )}
    </PortalCard>
  );
}
