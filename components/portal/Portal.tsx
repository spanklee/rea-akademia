"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AppLink } from "@/components/ui/AppLink";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Illustration";
import { ModeSwitcher } from "@/components/ui/ModeSwitcher";
import { can, isActive, ROLE_LABEL } from "@/lib/auth";
import { DEMO_TODAY } from "@/lib/demoClock";
import { formatDate } from "@/lib/format";
import { href } from "@/lib/paths";
import { useStore } from "@/lib/store";
import { AdminView } from "./AdminView";
import { AuthScreen, PendingScreen } from "./Auth";
import { StudentView } from "./StudentView";
import { TeacherView } from "./TeacherView";

/** Неутрален екран, докато състоянието се зареди от localStorage — без мигане на формата за вход. */
function Loading() {
  return (
    <div className="grid min-h-dvh place-items-center" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-4">
        <Logo />
        <span className="h-1.5 w-40 overflow-hidden rounded-full bg-lilac">
          <span className="block h-full w-1/3 animate-pulse rounded-full bg-violet" />
        </span>
        <span className="sr-only">Зареждане на „Дневник“…</span>
      </div>
    </div>
  );
}

export function Portal() {
  const { user, hydrated } = useStore();
  const reduce = useReducedMotion();
  if (!hydrated) return <Loading />;

  // Анимация само при преход Вход ↔ Дневник; смяната на роля/профил е мигновена.
  const screen = user ? "portal" : "auth";
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={screen}
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
        transition={{ duration: 0.2 }}
      >
        {user ? <PortalShell /> : <AuthScreen />}
      </motion.div>
    </AnimatePresence>
  );
}

function PortalShell() {
  const { user, users, dispatch } = useStore();
  if (!user) return null;
  const switchable = users.filter((u) => isActive(u) || u.id === user.id);

  return (
    <div className="min-h-dvh">
      <header className="no-print sticky top-0 z-40 px-3 pt-3 sm:px-5">
        <div className="glass mx-auto flex max-w-[1340px] flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2.5 shadow-soft ring-1 ring-ink/8">
          <div className="flex items-center gap-4">
            <AppLink href={href("/")} aria-label="Към сайта">
              <Logo />
            </AppLink>
            <span className="hidden h-6 w-px bg-ink/10 sm:block" aria-hidden />
            <span className="hidden font-bold text-violet-deep sm:inline">Дневник</span>
            {user.registered && <Badge tone="gray">регистриран профил</Badge>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ModeSwitcher />
            <label className="flex items-center gap-2 text-sm text-ink-3">
              <span className="hidden md:inline">Профил (демо):</span>
              <select
                value={user.id}
                onChange={(e) => dispatch({ type: "login", userId: e.target.value })}
                className="min-h-10 max-w-[52vw] rounded-full bg-card px-3 text-sm font-semibold text-ink ring-1 ring-ink/10 sm:max-w-none"
                aria-label="Смени демо профил"
              >
                {switchable.map((u) => (
                  <option key={u.id} value={u.id}>
                    {ROLE_LABEL[u.role]} — {u.name}
                    {u.status === "чака одобрение" ? " (чака одобрение)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <Button variant="ghost" size="sm" onClick={() => dispatch({ type: "logout" })}>
              Изход
            </Button>
          </div>
        </div>
        <div className="mx-auto mt-2 flex max-w-[1340px] flex-wrap items-center gap-x-3 gap-y-1 rounded-full bg-soon-soft px-4 py-1.5 text-xs font-semibold text-soon-ink" role="note">
          <span className="relative flex size-2" aria-hidden>
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-soon opacity-60 motion-reduce:hidden" />
            <span className="relative inline-flex size-2 rounded-full bg-soon" />
          </span>
          Демо режим · без сървър — промените се пазят само в този браузър
          <span className="num font-normal">· демо дата {formatDate(DEMO_TODAY)}</span>
          <span className="font-normal">· смени профила горе, за да видиш другите роли</span>
        </div>
      </header>

      <main className="mx-auto max-w-[1340px] px-4 pb-16 pt-6 sm:px-6">
        {/* key={user.id}: при смяна на профил изгледът се инициализира наново, без анимация. */}
        <div key={user.id}>
          {!isActive(user) ? (
            <PendingScreen user={user} />
          ) : (
            <>
              {(can(user, "profile:self") || can(user, "profile:child")) && user.studentId && (
                <StudentView studentId={user.studentId} asParent={user.role === "parent"} viewer={user.name} />
              )}
              {can(user, "grades:write") && <TeacherView user={user} />}
              {can(user, "enrollments:manage") && <AdminView />}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
