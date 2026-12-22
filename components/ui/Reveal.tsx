"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import type { ReactNode } from "react";

// Scroll-linked появяване: кратко, само веднъж и само с opacity/transform (без layout thrashing).
// При prefers-reduced-motion MotionConfig (components/Providers.tsx) изключва движението.
export function Reveal({
  children,
  delay = 0,
  y = 16,
  as = "div",
  ...rest
}: { children: ReactNode; delay?: number; y?: number; as?: "div" | "li" | "section" | "article" } & Omit<HTMLMotionProps<"div">, "children">) {
  const Tag = motion[as] as typeof motion.div;
  return (
    <Tag
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.45, delay, ease: [0.2, 0.7, 0.2, 1] }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
