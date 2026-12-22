"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/format";

/**
 * Споделен индикатор за активен таб/сегмент. С layoutId се плъзга между опциите;
 * при prefers-reduced-motion е статичен (без layout анимация).
 */
export function ActiveIndicator({ layoutId, className }: { layoutId: string; className?: string }) {
  const reduce = useReducedMotion();
  const cls = cn("absolute inset-0 rounded-full bg-card shadow-float-sm", className);
  if (reduce) return <span aria-hidden className={cls} />;
  return <motion.span aria-hidden layoutId={layoutId} className={cls} transition={{ type: "spring", stiffness: 500, damping: 40 }} />;
}

// Табове с плъзгащ се индикатор (layout transition) — споделен компонент за дневника и формите.
export function TabPills<T extends string>({
  value,
  onChange,
  items,
  label,
  className,
  size = "md",
}: {
  value: T;
  onChange: (v: T) => void;
  items: { id: T; label: ReactNode }[];
  label: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const layoutId = useId();
  return (
    <div role="tablist" aria-label={label} className={cn("inline-flex flex-wrap rounded-full bg-lilac p-1", className)}>
      {items.map((it) => {
        const on = it.id === value;
        return (
          <button
            key={it.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(it.id)}
            className={cn(
              "relative rounded-full font-semibold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)",
              size === "sm" ? "min-h-9 px-4 text-sm" : "min-h-10 px-5 text-sm",
              on ? "text-violet-deep" : "text-ink-3 hover:text-violet-deep",
            )}
          >
            {on && <ActiveIndicator layoutId={layoutId} />}
            <span className="relative">{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}
