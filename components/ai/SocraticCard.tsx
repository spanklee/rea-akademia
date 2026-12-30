"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { TabPills } from "@/components/ui/TabPills";
import { PortalCard } from "@/components/portal/PortalCard";
import { CardArt } from "@/components/ui/NotebookArt";

// „Сократов подсказвач — Скоро“: визуален модул без LLM. Показва трите степени на помощ
// върху примерна задача, за да е ясно как ще работи — без да решава задачата вместо ученика.

type Level = "hint" | "check" | "mini";

const LEVELS: { id: Level; label: string; title: string; example: string }[] = [
  {
    id: "hint",
    label: "1 · Насока",
    title: "Въпрос, а не готово решение",
    example: "„В какви мерни единици е дадено времето? А в какви трябва да бъде скоростта?“",
  },
  {
    id: "check",
    label: "2 · Проверка на стъпка",
    title: "Намира къде се къса логиката",
    example: "„Стъпка 2: записал си 1 h 30 min като 1,30 h. Колко часа са 30 минути?“",
  },
  {
    id: "mini",
    label: "3 · Мини-обяснение",
    title: "Аналогичен пример",
    example: "„Ако вървиш 10 km за 2 h, скоростта е 10 : 2 = 5 km/h. Опитай същото с твоите числа.“",
  },
];

export function SocraticCard() {
  const [level, setLevel] = useState<Level>("hint");
  const [dir, setDir] = useState(1);
  const idx = LEVELS.findIndex((l) => l.id === level);
  function go(next: Level) {
    setDir(LEVELS.findIndex((l) => l.id === next) >= idx ? 1 : -1);
    setLevel(next);
  }
  const reduce = useReducedMotion();
  const cur = LEVELS.find((l) => l.id === level)!;
  return (
    <PortalCard title="Сократов подсказвач" className="no-print relative overflow-hidden bg-lavender-soft" action={<Badge tone="amber">Скоро</Badge>}>
      <CardArt kind="geometry" tone="lime" className="opacity-90" />
      <p className="relative text-[15px] text-ink">Помага да мислиш сам, без да решава задачата вместо теб.</p>
      <TabPills className="relative mt-4" size="sm" label="Степен на помощ" value={level} onChange={go} items={LEVELS.map((l) => ({ id: l.id, label: l.label }))} />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={level}
          custom={dir}
          initial={reduce ? false : { opacity: 0, x: 24 * dir }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, x: -24 * dir }}
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
          className="pattern-ruled relative mt-3 rounded-2xl bg-card p-4 ring-1 ring-ink/8"
        >
          <p className="flex items-center gap-2 text-sm font-semibold text-ink-3">
            <span className="flex gap-1" aria-hidden>
              {LEVELS.map((l, i) => (
                <span key={l.id} className={i <= idx ? "h-1.5 w-5 rounded-full bg-violet" : "h-1.5 w-5 rounded-full bg-lilac"} />
              ))}
            </span>
            Стъпка {idx + 1} от {LEVELS.length} · {cur.title}
          </p>
          <p className="mt-1 font-serif text-[17px] italic leading-relaxed text-ink">{cur.example}</p>
        </motion.div>
      </AnimatePresence>
      <div className="relative mt-4 flex items-center gap-2 rounded-full border-[1.5px] border-dashed border-ink/25 bg-card/70 px-4 py-2" aria-disabled="true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="text-ink-3" aria-hidden>
          <rect x="5" y="11" width="14" height="9" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
        <span className="text-sm text-ink-3">Питай за задачата… · ще се отключи с пускането на асистента</span>
      </div>
    </PortalCard>
  );
}
