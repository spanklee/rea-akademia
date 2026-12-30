"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { tasksFor } from "@/data/curriculum";
import { cn } from "@/lib/format";
import { ERROR_TAGS } from "@/lib/errorTags";
import type { ErrorTag, Grade } from "@/types";
import { PortalCard } from "./PortalCard";

// Микро-интерактивна задача: избор или въвеждане на отговор и незабавно обяснение „защо“.

type Result = { ok: boolean; why: string } | null;

/** Най-близката задача до темата: точно съвпадение → обща първа дума → първата. */
function startIndex(tasks: { topic: string }[], topic?: string): number {
  if (!topic) return 0;
  const exact = tasks.findIndex((t) => t.topic === topic);
  if (exact >= 0) return exact;
  const head = topic.split(/[\s—-]+/)[0]!.toLocaleLowerCase("bg");
  const near = tasks.findIndex((t) => t.topic.toLocaleLowerCase("bg").startsWith(head));
  return near >= 0 ? near : 0;
}

export function PracticeTask({ grade, focus, onClearFocus }: { grade: Grade; focus?: { topic: string; tag: ErrorTag } | null; onClearFocus?: () => void }) {
  const tasks = useMemo(() => tasksFor(grade), [grade]);
  const [i, setI] = useState(() => startIndex(tasks, focus?.topic));
  const task = tasks[i % tasks.length]!;
  const [choice, setChoice] = useState<string | null>(null);
  const [value, setValue] = useState("");
  const [result, setResult] = useState<Result>(null);
  const [showHint, setShowHint] = useState(false);
  const [solved, setSolved] = useState(0);

  function reset(next = false) {
    setChoice(null);
    setValue("");
    setResult(null);
    setShowHint(false);
    if (next) setI((x) => x + 1);
  }

  function check(e?: FormEvent) {
    e?.preventDefault();
    if (task.type === "choice") {
      if (!choice) return;
      const opt = task.options.find((o) => o.id === choice);
      const ok = choice === task.correct;
      setResult({ ok, why: ok ? task.explanation : `${opt?.why ?? ""} ${task.explanation}`.trim() });
      if (ok) setSolved((s) => s + 1);
    } else {
      const n = Number(value.replace(",", ".").replace(/[^\d.\-]/g, ""));
      if (!value.trim() || Number.isNaN(n)) return;
      const ok = Math.abs(n - task.answer) < 1e-9;
      setResult({ ok, why: ok ? task.explanation : `Отговорът ${value.trim()} не е верен. ${task.explanation}` });
      if (ok) setSolved((s) => s + 1);
    }
  }

  return (
    <PortalCard
      title="Задача за загрявка"
      className="no-print"
      action={
        <div className="flex items-center gap-2">
          <Badge tone="gray">{task.topic}</Badge>
          {solved > 0 && <Badge tone="ok">решени: {solved}</Badge>}
        </div>
      }
    >
      {focus && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-overdue-soft px-3 py-2 text-sm text-overdue-ink">
          <span className="font-semibold">Упражнение срещу „{ERROR_TAGS[focus.tag].label}“</span>
          <span>· {focus.topic}</span>
          {onClearFocus && (
            <button type="button" onClick={onClearFocus} className="ml-auto rounded-full px-2 py-0.5 font-semibold underline-offset-2 hover:underline">
              Всички задачи
            </button>
          )}
          <span className="basis-full text-xs">{ERROR_TAGS[focus.tag].hint}</span>
        </div>
      )}
      <form onSubmit={check} className="space-y-4">
        <p className="text-[17px] leading-relaxed text-ink">{task.prompt}</p>

        {task.type === "choice" ? (
          <div role="radiogroup" aria-label="Отговори" className="grid gap-2 sm:grid-cols-2">
            {task.options.map((o) => {
              const picked = choice === o.id;
              const isCorrect = result && o.id === task.correct;
              const isWrong = result && picked && !result.ok;
              return (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={picked}
                  disabled={!!result}
                  onClick={() => setChoice(o.id)}
                  className={cn(
                    "num min-h-12 rounded-2xl px-4 text-left text-[16px] font-semibold ring-1 transition-[background-color,box-shadow,transform] active:scale-[.99]",
                    isCorrect
                      ? "bg-done-soft text-done-ink ring-done-ink/40"
                      : isWrong
                        ? "bg-overdue-soft text-overdue-ink ring-overdue-ink/40"
                        : picked
                          ? "bg-lavender-soft text-violet-deep ring-violet/50 shadow-soft"
                          : "bg-paper text-ink ring-ink/10 hover:ring-violet/40",
                  )}
                >
                  {o.text}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor={`pt-${task.id}`} className="sr-only">
              Вашият отговор
            </label>
            <input
              id={`pt-${task.id}`}
              inputMode="decimal"
              value={value}
              disabled={!!result}
              onChange={(e) => setValue(e.target.value)}
              className="num min-h-12 w-40 rounded-2xl bg-paper px-4 text-lg font-bold text-ink ring-1 ring-ink/15 focus:outline-none focus:ring-2 focus:ring-violet"
              placeholder="Отговор"
            />
            {task.unit && <span className="font-semibold text-ink-3">{task.unit}</span>}
            {!result && (
              <button type="button" onClick={() => setShowHint((v) => !v)} className="text-sm font-semibold text-violet-deep underline">
                {showHint ? "Скрий подсказката" : "Подсказка"}
              </button>
            )}
          </div>
        )}
        {showHint && task.type === "number" && !result && <p className="text-sm text-ink-3">{task.hint}</p>}

        <AnimatePresence mode="wait">
          {result ? (
            <motion.div
              key="res"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="status"
              className={cn("rounded-2xl p-4 ring-1", result.ok ? "bg-mint-soft ring-ok/30" : "bg-lavender-soft ring-violet/25")}
            >
              <p className="font-bold text-ink">{result.ok ? "Вярно!" : "Почти — ето защо:"}</p>
              <p className="mt-1 text-[15px] leading-relaxed text-ink">{result.why}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {!result.ok && (
                  <Button size="sm" variant="secondary" onClick={() => reset(false)}>
                    Опитай пак
                  </Button>
                )}
                <Button size="sm" onClick={() => reset(true)}>
                  Следваща задача
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.div key="check" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Button type="submit" disabled={task.type === "choice" ? !choice : !value.trim()}>
                Провери
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </form>
    </PortalCard>
  );
}
