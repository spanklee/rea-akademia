"use client";

import dynamic from "next/dynamic";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { href } from "@/lib/paths";
import { Illustration } from "@/components/ui/Illustration";
import { ACADEMY } from "@/data/academy";

const HeroScene = dynamic(() => import("./HeroScene"), {
  ssr: false,
  loading: () => <SceneFallback />,
});

function SceneFallback() {
  return (
    <div className="relative grid h-full w-full place-items-center">
      <Illustration name="nested-circles" className="w-[78%] max-w-[420px] animate-float" />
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

const FACTS = [
  { k: "2–7", v: "клас" },
  { k: "10", v: "пробни изпита в годината" },
  { k: "МОН", v: "критерии за оценяване" },
];

export function Hero() {
  const reduce = useReducedMotion();
  const [use3d, setUse3d] = useState(false);
  const { scrollY } = useScroll();
  const spiralY = useTransform(scrollY, [0, 800], [0, 160]);
  const spiralR = useTransform(scrollY, [0, 800], [0, 25]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px) and (pointer: fine)").matches;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setUse3d(desktop && !calm && hasWebGL());
  }, []);

  return (
    <section className="glow relative isolate overflow-hidden pb-14 pt-10 sm:pb-20 sm:pt-16" aria-labelledby="hero-title">
      {/* Златната спирала — паралакс фон с ниска плътност */}
      <motion.div
        aria-hidden
        style={reduce ? undefined : { y: spiralY, rotate: spiralR }}
        className="pointer-events-none absolute -right-40 -top-24 -z-10 w-[780px] opacity-[0.22] sm:-right-24"
      >
        <Illustration name="spiral" className="w-full" />
      </motion.div>

      <div className="mx-auto grid max-w-[1240px] items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.05fr_.95fr]">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
        >
          <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-violet-deep shadow-soft ring-1 ring-violet/15">
            <span className="size-2 rounded-full bg-lime" aria-hidden />
            Записване за летните курсове: {ACADEMY.rules.summerRegistration}
          </p>
          <h1 id="hero-title" className="text-[clamp(2.1rem,4.6vw,3.6rem)] font-bold leading-[1.05] tracking-[-0.01em] text-ink">
            Математика и български език за <span className="whitespace-nowrap text-violet">2–7 клас</span>
          </h1>
          <p className="mt-5 max-w-[34rem] text-lg leading-relaxed text-muted">
            Курсове за кандидатстване след 4 и 7 клас, пробни изпити по модела на МОН и летни групи — в малки групи
            в {ACADEMY.address.district}, София.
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
              <div key={f.k} className="rounded-2xl bg-white p-3.5 shadow-soft ring-1 ring-ink/8">
                <dt className="num text-2xl font-bold text-violet">{f.k}</dt>
                <dd className="mt-0.5 text-sm leading-snug text-ink-3">{f.v}</dd>
              </div>
            ))}
          </dl>
        </motion.div>

        <div className="relative mx-auto aspect-square w-full max-w-[520px]">
          <div aria-hidden className="absolute inset-[8%] -z-10 rounded-full bg-[radial-gradient(circle,rgb(195_191_242/.55),transparent_68%)]" />
          {use3d ? (
            <ErrorBoundary fallback={<SceneFallback />} label="HeroScene">
              <HeroScene onContextLost={() => setUse3d(false)} />
            </ErrorBoundary>
          ) : (
            <SceneFallback />
          )}
        </div>
      </div>
    </section>
  );
}
