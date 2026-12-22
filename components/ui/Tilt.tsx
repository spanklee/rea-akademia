"use client";

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import type { PointerEvent, ReactNode } from "react";
import { cn } from "@/lib/format";
import { useMediaQuery } from "@/lib/useClient";

/**
 * Лек, опционален наклон/паралакс (по подразбиране макс. 3°) — само за устройства с мишка
 * и изключен при prefers-reduced-motion. Използва се САМО за герой, каталожна илюстрация
 * и сцената на урока — никога за таблици, форми или списъци със задачи.
 */
export function Tilt({ children, max = 3, className }: { children: ReactNode; max?: number; className?: string }) {
  const reduce = useReducedMotion();
  const fine = useMediaQuery("(hover: hover) and (pointer: fine)", false);
  const on = fine && !reduce;
  const limit = Math.min(Math.max(max, 0), 4); // твърд таван 4°
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const cfg = { stiffness: 160, damping: 20, mass: 0.6 };
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-limit, limit]), cfg);
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [limit, -limit]), cfg);

  if (!on) return <div className={className}>{children}</div>;

  function move(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  }
  function leave() {
    px.set(0);
    py.set(0);
  }

  return (
    <div className={cn("[perspective:1200px]", className)} onPointerMove={move} onPointerLeave={leave}>
      <motion.div style={{ rotateX, rotateY, transformStyle: "preserve-3d" }} className="will-change-transform">
        {children}
      </motion.div>
    </div>
  );
}
