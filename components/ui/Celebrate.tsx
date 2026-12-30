"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

// Дискретен „искри“ ефект около бутон/бейдж при успех. Без библиотеки; при намалено движение — нищо.
// Родителят трябва да е relative; ефектът е pointer-events-none и aria-hidden.

const SPARKS = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2 + (i % 2 ? 0.2 : -0.1);
  const r = 46 + (i % 3) * 10;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.75, rot: (i * 47) % 180, shape: i % 3 };
});
const COLORS = ["var(--color-lime)", "var(--color-violet)", "var(--color-soon)", "var(--color-mint-chip-ink)"];

// Собствен AnimatePresence: нулира наследения контекст (напр. от списък с initial={false}),
// иначе framer-motion пропуска входната анимация на новомонтираните частици.
export function Sparks({ burstKey }: { burstKey: number }) {
  const reduce = useReducedMotion();
  return <AnimatePresence>{!reduce && burstKey > 0 && <SparkBurst key={burstKey} />}</AnimatePresence>;
}

function SparkBurst() {
  return (
    <span aria-hidden className="no-print pointer-events-none absolute left-1/2 top-1/2 z-10">
      {SPARKS.map((s, i) => (
        <motion.span
          key={i}
          className="absolute block"
          style={{ width: s.shape === 0 ? 7 : 5, height: s.shape === 0 ? 7 : s.shape === 1 ? 10 : 5, background: COLORS[i % COLORS.length], borderRadius: s.shape === 2 ? 9999 : 2, marginLeft: -3, marginTop: -3 }}
          // Ключови кадри вместо initial: така ефектът работи и вътре в AnimatePresence initial={false}.
          animate={{ x: [0, s.x], y: [0, s.y], scale: [0.4, 1], opacity: [1, 1, 0], rotate: [0, s.rot] }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1], delay: (i % 4) * 0.02 }}
        />
      ))}
    </span>
  );
}

/** Изрисуващ се чекмарк в кръг (spring). */
export function CheckBurst(props: { size?: number; className?: string }) {
  return (
    <AnimatePresence>
      <CheckSvg key="check" {...props} />
    </AnimatePresence>
  );
}

function CheckSvg({ size = 20, className }: { size?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
      animate={reduce ? { scale: 1 } : { scale: [0.4, 1], rotate: [-20, 0] }}
      transition={{ type: "spring", stiffness: 520, damping: 18 }}
    >
      <circle cx="12" cy="12" r="10" strokeWidth="2" opacity=".35" />
      <motion.path d="M7 12.5l3.2 3.2L17 9" animate={reduce ? { pathLength: 1 } : { pathLength: [0, 1] }} transition={{ duration: 0.35, delay: 0.1 }} />
    </motion.svg>
  );
}
