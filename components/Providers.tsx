"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";
import { StoreProvider } from "@/lib/store";

// Глобални доставчици: споделено състояние и анимации, които уважават prefers-reduced-motion.
export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 420, damping: 36, mass: 0.8 }}>
      <StoreProvider>{children}</StoreProvider>
    </MotionConfig>
  );
}
