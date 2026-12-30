"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useMemo } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/NotebookArt";
import { ERROR_TAGS, errorLedger } from "@/lib/errorTags";
import { formatDate } from "@/lib/format";
import type { Assignment, ErrorTag } from "@/types";
import { PortalCard } from "./PortalCard";

// „Карта на грешките“: най-честите типове грешки от прегледаните задачи и бърз път към упражнение.

export function ErrorLedger({ assignments, onPractice, readOnly }: { assignments: Assignment[]; onPractice?: (topic: string, tag: ErrorTag) => void; readOnly?: boolean }) {
  const reduce = useReducedMotion();
  const rows = useMemo(() => errorLedger(assignments).slice(0, 4), [assignments]);
  const reviewed = assignments.filter((a) => a.status === "reviewed").length;
  const max = rows[0]?.count ?? 1;

  return (
    <PortalCard title="Карта на грешките" action={<Badge tone="gray">от {reviewed} прегледани</Badge>} className="print-avoid-break">
      {rows.length === 0 ? (
        <EmptyState art="geometry" title="Още няма маркирани грешки">
          След всеки преглед преподавателят може да отбележи типа грешка — тук ще видиш кое се повтаря.
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {rows.map((r, i) => {
            const meta = ERROR_TAGS[r.tag];
            const topic = r.topics[0] ?? meta.practiceTopic;
            return (
              <li key={r.tag} className="pattern-dots rounded-2xl bg-paper p-4 ring-1 ring-ink/8">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="num grid size-9 shrink-0 place-items-center rounded-xl bg-overdue-soft text-sm font-bold text-overdue-ink" aria-hidden>
                    {r.count}×
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">{meta.label}</span>
                    <span className="block text-xs text-ink-3">
                      в {r.topics.join(", ")} · последно {formatDate(r.last.slice(0, 10))}
                    </span>
                  </span>
                  {!readOnly && onPractice && (
                    <Button size="sm" variant={i === 0 ? "primary" : "secondary"} onClick={() => onPractice(topic, r.tag)}>
                      Упражни тази тема
                    </Button>
                  )}
                </div>
                <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-lilac" aria-hidden>
                  <motion.span
                    data-print-bar=""
                    className="block h-full rounded-full bg-overdue"
                    style={{ "--final-w": `${(r.count / max) * 100}%` } as React.CSSProperties}
                    initial={reduce ? false : { width: 0 }}
                    whileInView={{ width: `${(r.count / max) * 100}%` }}
                    viewport={{ once: true }}
                    transition={{ type: "spring", stiffness: 80, damping: 18, delay: i * 0.06 }}
                  />
                </span>
                <p className="mt-2 text-sm text-ink-3">{meta.hint}</p>
              </li>
            );
          })}
        </ul>
      )}
    </PortalCard>
  );
}
