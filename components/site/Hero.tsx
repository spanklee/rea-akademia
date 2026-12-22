"use client";

import dynamic from "next/dynamic";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { Illustration } from "@/components/ui/Illustration";
import { ACADEMY } from "@/data/academy";
import { MOCK_EXAMS } from "@/data/exams";
import { cn } from "@/lib/format";
import { href } from "@/lib/paths";
import type { IllustrationName } from "@/types";
import { SCENE_MODES, type SceneMode } from "./sceneModes";

const HeroScene = dynamic(() => import("./HeroScene"), {
  ssr: false,
  loading: () => <SceneFallback mode="geometry" />,
});

const FALLBACK_ART: Record<SceneMode, IllustrationName> = {
  geometry: "nested-circles",
  wave: "sine-wave",
  symmetry: "cross-circles",
};

/** Статична композиция: илюстрация от PDF-а върху чертожна сетка, с мека контактна сянка. */
function SceneFallback({ mode }: { mode: SceneMode }) {
  return (
    <div className="relative grid h-full w-full place-items-center">
      <div aria-hidden className="bg-grid-fine absolute inset-[10%] rounded-full [mask-image:radial-gradient(circle,black_40%,transparent_70%)]" />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={mode}
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.3 }}
          className="relative grid w-[72%] max-w-[400px] place-items-center"
        >
          <Illustration name={FALLBACK_ART[mode]} className="w-full animate-float drop-shadow-[0_18px_22px_rgb(32_34_63/0.16)]" />
        </motion.div>
      </AnimatePresence>
      <div aria-hidden className="absolute bottom-[9%] h-5 w-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgb(32_34_63/0.16),transparent)]" />
    </div>
  );
}

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Слаб хардуер: малко ядра/памет или режим за пестене на данни. */
function isLowEnd(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return (nav.hardwareConcurrency ?? 8) <= 2 || (nav.deviceMemory ?? 8) <= 2 || !!nav.connection?.saveData;
}

const FACTS = [
  { k: "2–7", v: "клас" },
  { k: String(MOCK_EXAMS.length), v: "пробни изпита в годината" },
  { k: "МОН", v: "критерии за оценяване" },
];

export function Hero() {
  const reduce = useReducedMotion();
  const [use3d, setUse3d] = useState(false);
  const [why, setWhy] = useState<string | null>(null);
  const [mode, setMode] = useState<SceneMode>("geometry");
  // ?3d=1 — принудително 3D за тест (игнорира проверките за слаб хардуер и производителност).
  const [force3d, setForce3d] = useState(false);
  const { scrollY } = useScroll();
  const spiralY = useTransform(scrollY, [0, 800], [0, 160]);
  const spiralR = useTransform(scrollY, [0, 800], [0, 25]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px) and (pointer: fine)").matches;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gl = hasWebGL();
    const force = new URLSearchParams(window.location.search).get("3d") === "1";
    const low = !force && isLowEnd();
    setForce3d(force);
    setUse3d((desktop || force) && !calm && gl && !low);
    setWhy(calm ? "намалено движение" : !gl ? "без WebGL" : low ? "пестене на ресурси" : !desktop ? null : null);
  }, []);

  const cycle = useCallback(() => {
    setMode((m) => SCENE_MODES[(SCENE_MODES.findIndex((x) => x.id === m) + 1) % SCENE_MODES.length]!.id);
  }, []);
  const fallTo2d = useCallback((reason: string) => {
    setUse3d(false);
    setWhy(reason);
  }, []);

  const caption = SCENE_MODES.find((m) => m.id === mode)?.caption ?? "";

  return (
    <section className="glow relative isolate overflow-hidden pb-14 pt-10 sm:pb-20 sm:pt-16" aria-labelledby="hero-title">
      <div aria-hidden className="bg-grid pointer-events-none absolute inset-0 -z-20 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
      {/* Златната спирала — паралакс фон с ниска плътност */}
      <motion.div
        aria-hidden
        style={reduce ? undefined : { y: spiralY, rotate: spiralR }}
        className="pointer-events-none absolute -right-40 -top-24 -z-10 w-[780px] opacity-[0.22] sm:-right-24"
      >
        <Illustration name="spiral" className="w-full" />
      </motion.div>

      <div className="mx-auto grid max-w-[1240px] items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.05fr_.95fr]">
        <motion.div initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-card px-3 py-1.5 text-sm font-semibold text-violet-deep shadow-soft ring-1 ring-violet/15">
            <span className="size-2 rounded-full bg-lime" aria-hidden />
            Записване за летните курсове: {ACADEMY.rules.summerRegistration}
          </p>
          <h1 id="hero-title" className="text-display font-bold tracking-[-0.01em] text-ink">
            Математика и български език за <span className="whitespace-nowrap text-violet">2–7 клас</span>
          </h1>
          <p className="mt-5 max-w-[34rem] text-lg leading-relaxed text-muted">
            Курсове за кандидатстване след 4 и 7 клас, пробни изпити по модела на МОН и летни групи — в малки групи в {ACADEMY.address.district}, София.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={href("/kursove")} size="lg">
              Разгледай курсовете
            </ButtonLink>
            <ButtonLink href={href("/kontakti", { hash: "konsultacia" })} size="lg" variant="secondary">
              Безплатна консултация
            </ButtonLink>
          </div>
          <dl className="mt-10 grid max-w-[30rem] grid-cols-3 gap-3">
            {FACTS.map((f) => (
              <div key={f.k} className="rounded-2xl bg-card p-3.5 shadow-soft ring-1 ring-ink/8">
                <dt className="num text-2xl font-bold text-violet">{f.k}</dt>
                <dd className="mt-0.5 text-sm leading-snug text-ink-3">{f.v}</dd>
              </div>
            ))}
          </dl>
        </motion.div>

        <div className="relative mx-auto w-full max-w-[520px]">
          <div className="relative aspect-square w-full">
            <div aria-hidden className="absolute inset-[8%] -z-10 rounded-full bg-[radial-gradient(circle,var(--glow-a),transparent_68%)]" />
            {use3d ? (
              <ErrorBoundary fallback={<SceneFallback mode={mode} />} label="HeroScene">
                <HeroScene mode={mode} onCycle={cycle} onContextLost={() => fallTo2d("загубен WebGL контекст")} onLowPerf={force3d ? undefined : () => fallTo2d("пестене на ресурси")} />
              </ErrorBoundary>
            ) : (
              <button type="button" onClick={cycle} className="h-full w-full rounded-full" aria-label={`Смени режима на илюстрацията (сега: ${SCENE_MODES.find((m) => m.id === mode)?.label})`}>
                <SceneFallback mode={mode} />
              </button>
            )}
          </div>

          <div className="mt-2 flex flex-col items-center gap-2">
            <div role="radiogroup" aria-label="Режим на сцената" className="relative inline-flex rounded-full bg-card p-1 shadow-soft ring-1 ring-ink/8">
              {SCENE_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={mode === m.id}
                  onClick={() => setMode(m.id)}
                  className={cn("relative min-h-10 rounded-full px-4 text-sm font-semibold transition-colors", mode === m.id ? "text-on-violet" : "text-ink-3 hover:text-violet-deep")}
                >
                  {mode === m.id && <motion.span layoutId="scene-mode" className="absolute inset-0 rounded-full bg-violet" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                  <span className="relative">{m.label}</span>
                </button>
              ))}
            </div>
            <p className="text-center text-sm text-ink-3" aria-live="polite">
              {caption}
              {use3d ? " · клик за смяна, плъзгане за завъртане" : why ? ` · статичен изглед (${why})` : ""}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
