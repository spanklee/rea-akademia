"use client";

import { motion } from "framer-motion";
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/format";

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
              "relative rounded-full font-semibold transition-colors",
              size === "sm" ? "min-h-9 px-4 text-sm" : "min-h-10 px-5 text-sm",
              on ? "text-violet-deep" : "text-ink-3 hover:text-violet-deep",
            )}
          >
            {on && <motion.span layoutId={layoutId} className="absolute inset-0 rounded-full bg-card shadow-soft" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
            <span className="relative">{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}
