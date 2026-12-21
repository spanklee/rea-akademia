"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Illustration, Logo } from "@/components/ui/Illustration";
import { DEMO_USERS } from "@/data/demo-portal";
import { can, ROLE_LABEL } from "@/lib/auth";
import { href } from "@/lib/paths";
import { useStore } from "@/lib/store";
import type { Role } from "@/types";
import { AdminView } from "./AdminView";
import { StudentView } from "./StudentView";
import { TeacherView } from "./TeacherView";

const ROLE_HINT: Record<Role, string> = {
  student: "График, оценки, присъствия, пробни изпити и напътствия.",
  parent: "Профилът на детето — същите данни, само за четене.",
  teacher: "Група, оценки, присъствие и рецензии на живо.",
  admin: "Заявки за записване, документи, отзиви и списъци.",
};
const ROLE_ILL = { student: "pythagoras-a", parent: "nested-circles", teacher: "angle", admin: "half-circles" } as const;

function Login() {
  const { dispatch } = useStore();
  const [err, setErr] = useState<string | null>(null);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") ?? "").trim().toLowerCase();
    const u = DEMO_USERS.find((x) => x.email === email);
    if (!u) return setErr("Няма демо профил с този имейл. Изберете роля отдясно.");
    dispatch({ type: "login", userId: u.id });
  }

  return (
    <div className="glow min-h-dvh">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between px-4 py-5 sm:px-6">
        <a href={href("/")} aria-label="Към сайта">
          <Logo />
        </a>
        <a href={href("/")} className="text-sm font-semibold text-violet hover:underline">
          ← Към сайта
        </a>
      </div>
      <main className="mx-auto grid max-w-[1240px] gap-10 px-4 pb-16 pt-6 sm:px-6 lg:grid-cols-[.85fr_1.15fr]">
        <div>
          <Badge tone="lime">Демо среда</Badge>
          <h1 className="mt-4 text-[clamp(2rem,4vw,3rem)] font-bold leading-[1.05]">Дневник</h1>
          <p className="mt-3 max-w-md text-lg text-muted">Електронен дневник на „Рея“ за ученици, родители, преподаватели и администрация.</p>
          <form onSubmit={submit} className="mt-8 max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-soft ring-1 ring-ink/5" noValidate>
            <Field label="Имейл" htmlFor="lg-email" hint="Демо: iva@demo.rea, maria@demo.rea, teacher@demo.rea, admin@demo.rea">
              <Input id="lg-email" name="email" type="email" autoComplete="username" />
            </Field>
            <Field label="Парола" htmlFor="lg-pass" hint="В демо режима паролата не се проверява.">
              <Input id="lg-pass" name="password" type="password" autoComplete="current-password" />
            </Field>
            {err && (
              <p role="alert" className="text-sm font-semibold text-danger">
                {err}
              </p>
            )}
            <Button type="submit" className="w-full">
              Вход
            </Button>
          </form>
        </div>
        <div>
          <h2 className="mb-4 text-lg font-bold">Бърз вход по роля</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {DEMO_USERS.map((u, i) => (
              <motion.button
                key={u.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                onClick={() => dispatch({ type: "login", userId: u.id })}
                className="group flex flex-col items-start rounded-3xl bg-white p-6 text-left shadow-soft ring-1 ring-ink/5 transition-shadow hover:shadow-lift hover:ring-violet/30"
              >
                <Illustration name={ROLE_ILL[u.role]} className="h-20 w-auto transition-transform group-hover:scale-105" />
                <Badge tone="violet" className="mt-4">
                  {ROLE_LABEL[u.role]}
                </Badge>
                <p className="mt-2 text-lg font-bold">{u.name}</p>
                <p className="mt-1 text-sm text-muted">{ROLE_HINT[u.role]}</p>
              </motion.button>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

export function Portal() {
  const { user, dispatch } = useStore();
  if (!user) return <Login />;

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5">
        <div className="glass mx-auto flex max-w-[1340px] flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2.5 shadow-soft ring-1 ring-ink/8">
          <div className="flex items-center gap-4">
            <a href={href("/")} aria-label="Към сайта">
              <Logo />
            </a>
            <span className="hidden h-6 w-px bg-ink/10 sm:block" aria-hidden />
            <span className="hidden font-bold text-violet sm:inline">Дневник</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-sm text-muted">
              <span className="hidden md:inline">Роля (демо):</span>
              <select
                value={user.id}
                onChange={(e) => dispatch({ type: "login", userId: e.target.value })}
                className="min-h-10 max-w-[52vw] rounded-full bg-white px-3 text-sm font-semibold text-ink ring-1 ring-ink/10 sm:max-w-none"
                aria-label="Смени демо роля"
              >
                {DEMO_USERS.map((u) => (
                  <option key={u.id} value={u.id}>
                    {ROLE_LABEL[u.role]} — {u.name}
                  </option>
                ))}
              </select>
            </label>
            <Button variant="ghost" size="sm" onClick={() => dispatch({ type: "logout" })}>
              Изход
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1340px] px-4 pb-16 pt-6 sm:px-6">
        <AnimatePresence mode="wait">
          <motion.div key={user.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
            {(can(user, "profile:self") || can(user, "profile:child")) && user.studentId && (
              <StudentView studentId={user.studentId} asParent={user.role === "parent"} viewer={user.name} />
            )}
            {can(user, "grades:write") && <TeacherView user={user} />}
            {can(user, "enrollments:manage") && <AdminView />}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
