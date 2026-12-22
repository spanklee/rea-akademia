"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { AppLink } from "@/components/ui/AppLink";
import { Logo } from "@/components/ui/Illustration";
import { ModeSwitcher } from "@/components/ui/ModeSwitcher";
import { cn } from "@/lib/format";
import { href, SITE_NAV, type Route } from "@/lib/paths";

export function Header({ active }: { active: Route }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const enrollActive = active === "/zapisvane";

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-5">
      <div
        className={cn(
          "glass mx-auto flex max-w-[1240px] items-center justify-between gap-4 rounded-2xl px-4 py-2.5 ring-1 transition-shadow sm:px-5",
          scrolled ? "shadow-soft ring-ink/10" : "ring-ink/5",
        )}
      >
        <AppLink href={href("/")} className="shrink-0" aria-label="Рея — начало" aria-current={active === "/" ? "page" : undefined}>
          <Logo />
        </AppLink>

        <nav aria-label="Основна навигация" className="hidden items-center gap-1 lg:flex">
          {SITE_NAV.map((n) => {
            const isActive = active === n.route;
            return (
              <AppLink
                key={n.route}
                href={href(n.route)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative rounded-full px-3 py-2 text-[15px] font-semibold transition-colors",
                  isActive ? "bg-lavender-soft text-violet-deep" : "text-ink hover:bg-lilac hover:text-violet-deep",
                )}
              >
                {n.label}
                {isActive && <span aria-hidden className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-violet" />}
              </AppLink>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <ModeSwitcher className="hidden xl:inline-flex" />
          <AppLink
            href={href("/portal")}
            className="hidden min-h-11 items-center gap-2 rounded-full px-4 text-[15px] font-semibold text-violet-deep ring-1 ring-violet/30 hover:bg-lilac sm:inline-flex"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M4 5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2z" />
              <path d="M8 7h6M8 11h6" />
            </svg>
            Дневник
          </AppLink>
          <AppLink
            href={href("/zapisvane")}
            aria-current={enrollActive ? "page" : undefined}
            className={cn(
              "hidden min-h-11 items-center rounded-full px-5 text-[15px] font-semibold shadow-soft transition-colors sm:inline-flex",
              enrollActive ? "bg-violet-press text-on-violet ring-2 ring-lime ring-offset-2" : "bg-violet text-on-violet hover:bg-violet-press",
            )}
          >
            Запиши се
          </AppLink>
          <button
            className="grid size-11 place-items-center rounded-full text-ink hover:bg-lilac lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Затвори менюто" : "Отвори менюто"}
            onClick={() => setOpen((v) => !v)}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-nav"
            aria-label="Мобилна навигация"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mx-auto mt-2 flex max-w-[1240px] flex-col gap-1 rounded-2xl bg-card p-3 shadow-lift ring-1 ring-ink/10 lg:hidden"
          >
            <AppLink href={href("/")} aria-current={active === "/" ? "page" : undefined} className={cn("rounded-xl px-4 py-3 font-semibold", active === "/" ? "bg-lavender-soft text-violet-deep" : "text-ink hover:bg-lilac")}>
              Начало
            </AppLink>
            {SITE_NAV.map((n) => (
              <AppLink
                key={n.route}
                href={href(n.route)}
                aria-current={active === n.route ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={cn("rounded-xl px-4 py-3 font-semibold", active === n.route ? "bg-lavender-soft text-violet-deep" : "text-ink hover:bg-lilac")}
              >
                {n.label}
              </AppLink>
            ))}
            <div className="mt-1 flex items-center justify-between gap-3 rounded-xl px-4 py-2">
              <span className="text-sm font-semibold text-ink-3">Визуален режим</span>
              <ModeSwitcher />
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <AppLink href={href("/portal")} className="inline-flex min-h-11 items-center justify-center rounded-full bg-card font-semibold text-violet-deep ring-1 ring-violet/30">
                Дневник
              </AppLink>
              <AppLink
                href={href("/zapisvane")}
                aria-current={enrollActive ? "page" : undefined}
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-violet font-semibold text-on-violet"
              >
                Запиши се
              </AppLink>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
