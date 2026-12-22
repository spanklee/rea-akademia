"use client";

import { motion } from "framer-motion";
import { useState, type FormEvent } from "react";
import { AppLink } from "@/components/ui/AppLink";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { TabPills } from "@/components/ui/TabPills";
import { Illustration, Logo } from "@/components/ui/Illustration";
import { ModeSwitcher } from "@/components/ui/ModeSwitcher";
import { DEMO_PORTAL, DEMO_USERS } from "@/data/demo-portal";
import { ROLE_LABEL } from "@/lib/auth";
import { cn, uid } from "@/lib/format";
import { href } from "@/lib/paths";
import { useStore } from "@/lib/store";
import type { Grade, PortalUser, Role, Student, Subject } from "@/types";

// Вход и регистрация в „Дневник“ (демо режим).
// Пароли не се записват: регистрацията пази само метаданни (име, имейл, роля, статус)
// в localStorage. В продукция тази форма се заменя с Supabase Auth или друг доставчик.

const ROLE_HINT: Record<Role, string> = {
  student: "График, оценки, присъствия, пробни изпити и напътствия.",
  parent: "Профилът на детето — същите данни, само за четене.",
  teacher: "Група, оценки, присъствие и рецензии на живо.",
  admin: "Заявки, документи, плащания, акаунти и отзиви.",
};
const ROLE_ILL = { student: "pythagoras-a", parent: "nested-circles", teacher: "angle", admin: "half-circles" } as const;
const GRADES: Grade[] = [2, 3, 4, 6, 7];
const SUBJECTS: Subject[] = ["Математика", "Български език"];

type Mode = "login" | "register";
type RegRole = Exclude<Role, "admin">;

export function AuthScreen() {
  const [mode, setMode] = useState<Mode>("login");
  return (
    <div className="glow min-h-dvh">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between px-4 py-5 sm:px-6">
        <AppLink href={href("/")} aria-label="Към сайта">
          <Logo />
        </AppLink>
        <div className="flex items-center gap-3">
          <ModeSwitcher />
          <AppLink href={href("/")} className="text-sm font-semibold text-violet-deep hover:underline">
            ← Към сайта
          </AppLink>
        </div>
      </div>
      <main className="mx-auto grid max-w-[1240px] gap-10 px-4 pb-16 pt-4 sm:px-6 lg:grid-cols-[1fr_1fr]">
        <div>
          <Badge tone="lime">Демо среда</Badge>
          <h1 className="mt-4 text-[clamp(2rem,4vw,3rem)] font-bold leading-[1.05]">Дневник</h1>
          <p className="mt-3 max-w-md text-lg text-ink-3">Електронен дневник на „Рея“ за ученици, родители, преподаватели и администрация.</p>

          <TabPills
            className="mt-8"
            label="Вход или регистрация"
            value={mode}
            onChange={setMode}
            items={[
              { id: "login" as Mode, label: "Вход" },
              { id: "register" as Mode, label: "Регистрация" },
            ]}
          />

          <div role="tabpanel" aria-label={mode === "login" ? "Вход" : "Регистрация"} className="mt-4 max-w-lg">
            {mode === "login" ? <LoginForm onRegister={() => setMode("register")} /> : <RegisterForm />}
          </div>
        </div>

        <DemoProfiles />
      </main>
    </div>
  );
}

function LoginForm({ onRegister }: { onRegister: () => void }) {
  const { dispatch, users } = useStore();
  const [err, setErr] = useState<string | null>(null);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") ?? "").trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr("Въведете валиден имейл.");
    const u = users.find((x) => x.email.toLowerCase() === email);
    if (!u) return setErr("Няма профил с този имейл. Регистрирайте се или изберете демо профил.");
    if (u.status === "отказан") return setErr("Регистрацията с този имейл е отказана. Свържете се с администрацията.");
    dispatch({ type: "login", userId: u.id });
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl bg-card p-6 shadow-soft ring-1 ring-ink/8" noValidate>
      <Field label="Имейл" htmlFor="lg-email" hint="Демо: iva@demo.rea · maria@demo.rea · teacher@demo.rea · admin@demo.rea">
        <Input id="lg-email" name="email" type="email" autoComplete="username" />
      </Field>
      <Field label="Парола" htmlFor="lg-pass" hint="В демо режима паролата не се проверява и не се записва.">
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
      <p className="text-center text-sm text-ink-3">
        Нямате профил?{" "}
        <button type="button" onClick={onRegister} className="font-semibold text-violet-deep underline">
          Регистрация
        </button>
      </p>
    </form>
  );
}

function RegisterForm() {
  const { dispatch, users, state } = useStore();
  const [role, setRole] = useState<RegRole>("student");
  const [err, setErr] = useState<string | null>(null);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") ?? "").trim().replace(/\s+/g, " ");
    const email = String(fd.get("email") ?? "").trim().toLowerCase();
    if (name.split(" ").length < 2) return setErr("Въведете име и фамилия.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr("Въведете валиден имейл.");
    if (users.some((u) => u.email.toLowerCase() === email)) return setErr("Вече има профил с този имейл — използвайте „Вход“.");
    if (!fd.get("consent")) return setErr("Нужно е съгласие с обработката на лични данни.");

    const now = new Date().toISOString();
    const base: PortalUser = { id: uid("u"), name, email, role, registered: true, createdAt: now, status: "активен" };

    if (role === "student") {
      const grade = Number(fd.get("grade")) as Grade;
      if (!GRADES.includes(grade)) return setErr("Изберете клас.");
      const student: Student = { id: uid("s"), name, grade, groupIds: [] };
      dispatch({ type: "register", account: { ...base, studentId: student.id }, student, login: true });
      return;
    }

    if (role === "teacher") {
      const subject = String(fd.get("subject")) as Subject;
      if (!SUBJECTS.includes(subject)) return setErr("Изберете предмет.");
      dispatch({ type: "register", account: { ...base, subject, status: "чака одобрение", groupIds: [] }, login: true });
      return;
    }

    // Родител: свързва се със съществуващ профил на ученик по имейл или създава нов запис за детето.
    const childEmail = String(fd.get("childEmail") ?? "").trim().toLowerCase();
    const childName = String(fd.get("childName") ?? "").trim().replace(/\s+/g, " ");
    const childGrade = Number(fd.get("childGrade")) as Grade;
    const linked = childEmail ? users.find((u) => u.role === "student" && u.email.toLowerCase() === childEmail) : undefined;
    if (childEmail && !linked) return setErr("Няма ученически профил с този имейл. Оставете полето празно, за да създадете профил на детето.");
    if (linked?.studentId) {
      dispatch({ type: "register", account: { ...base, studentId: linked.studentId }, login: true });
      return;
    }
    if (childName.split(" ").length < 2) return setErr("Въведете име и фамилия на детето.");
    if (!GRADES.includes(childGrade)) return setErr("Изберете клас на детето.");
    const student: Student = { id: uid("s"), name: childName, grade: childGrade, groupIds: [] };
    dispatch({ type: "register", account: { ...base, studentId: student.id }, student, login: true });
  }

  const pendingTeachers = state.accounts.filter((u) => u.role === "teacher" && u.status === "чака одобрение").length;

  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl bg-card p-6 shadow-soft ring-1 ring-ink/8" noValidate>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-ink">Регистрирам се като</legend>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Роля">
          {(["student", "teacher", "parent"] as RegRole[]).map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={role === r}
              onClick={() => {
                setRole(r);
                setErr(null);
              }}
              className={cn(
                "min-h-12 rounded-2xl text-[15px] font-semibold ring-1 transition-colors",
                role === r ? "bg-violet text-on-violet ring-violet" : "bg-paper text-ink ring-ink/10 hover:ring-violet/40",
              )}
            >
              {ROLE_LABEL[r] === "Преподавател" ? "Учител" : ROLE_LABEL[r]}
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm text-ink-3">
          Администраторски профили не се създават чрез регистрация.
          {role === "teacher" && " Профилът на учител се активира след одобрение от администратор."}
        </p>
      </fieldset>

      <Field label={role === "parent" ? "Вашето име и фамилия" : "Име и фамилия"} htmlFor="rg-name">
        <Input id="rg-name" name="name" autoComplete="name" />
      </Field>
      <Field label="Имейл" htmlFor="rg-email">
        <Input id="rg-email" name="email" type="email" autoComplete="email" />
      </Field>

      {role === "student" && (
        <Field label="Клас" htmlFor="rg-grade">
          <Select id="rg-grade" name="grade" defaultValue="">
            <option value="">Изберете…</option>
            {GRADES.map((g) => (
              <option key={g} value={g}>
                {g} клас
              </option>
            ))}
          </Select>
        </Field>
      )}

      {role === "teacher" && (
        <Field label="Предмет" htmlFor="rg-subject">
          <Select id="rg-subject" name="subject" defaultValue="">
            <option value="">Изберете…</option>
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </Field>
      )}

      {role === "parent" && (
        <div className="space-y-4 rounded-2xl bg-paper p-4 ring-1 ring-ink/8">
          <Field label="Имейл на детето (ако вече има профил)" htmlFor="rg-child-email" hint="Попълнете, за да свържем профилите. Иначе въведете данните по-долу.">
            <Input id="rg-child-email" name="childEmail" type="email" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
            <Field label="Име и фамилия на детето" htmlFor="rg-child-name">
              <Input id="rg-child-name" name="childName" />
            </Field>
            <Field label="Клас" htmlFor="rg-child-grade">
              <Select id="rg-child-grade" name="childGrade" defaultValue="">
                <option value="">—</option>
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g} клас
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </div>
      )}

      <label className="flex items-start gap-3 text-sm text-ink">
        <input type="checkbox" name="consent" className="mt-0.5 size-5 accent-violet" />
        Съгласен/съгласна съм „Рея“ да обработва въведените данни за целите на обучението (GDPR).
      </label>
      <p className="text-sm text-ink-3">Демо режим: парола не се задава и не се записва. Пазят се само име, имейл, роля и статус — в този браузър.</p>
      {err && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {err}
        </p>
      )}
      <Button type="submit" className="w-full">
        Създай профил
      </Button>
      {pendingTeachers > 0 && <p className="text-center text-xs text-ink-3">Учители, чакащи одобрение в този браузър: {pendingTeachers}</p>}
    </form>
  );
}

function DemoProfiles() {
  const { dispatch } = useStore();
  return (
    <div>
      <h2 className="text-lg font-bold">Демо профили за тест</h2>
      <p className="mb-4 text-sm text-ink-3">Вход с един клик, без регистрация. Данните са измислени.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {DEMO_USERS.map((u, i) => (
          <motion.button
            key={u.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => dispatch({ type: "login", userId: u.id })}
            className={cn(
              "group flex flex-col items-start rounded-3xl bg-card p-6 text-left shadow-soft ring-1 transition-shadow hover:shadow-lift",
              u.role === "admin" ? "ring-[#e5c66b] hover:ring-[#d4ad3c]" : "ring-ink/8 hover:ring-violet/30",
            )}
          >
            <Illustration name={ROLE_ILL[u.role]} className="h-20 w-auto transition-transform group-hover:scale-105" />
            <div className="mt-4 flex flex-wrap gap-1.5">
              <Badge tone="violet">{ROLE_LABEL[u.role]}</Badge>
              {u.role === "admin" && <Badge tone="amber">само за тест</Badge>}
            </div>
            <p className="mt-2 text-lg font-bold text-ink">{u.role === "admin" ? "Тестов вход като администратор (демо)" : u.name}</p>
            <p className="mt-1 text-sm text-ink-3">{ROLE_HINT[u.role]}</p>
          </motion.button>
        ))}
      </div>
    </div>
  );
}

/** Екран за учител, чийто профил още не е одобрен. */
export function PendingScreen({ user }: { user: PortalUser }) {
  const { dispatch } = useStore();
  // В демо режима активираме за тест с групите по предмета на учителя.
  const demoGroups = DEMO_PORTAL.groups.filter((g) => g.subject === (user.subject ?? "Математика")).map((g) => g.id);
  return (
    <div className="mx-auto max-w-2xl rounded-3xl bg-card p-8 shadow-soft ring-1 ring-ink/8">
      <Badge tone="amber">чака одобрение</Badge>
      <h1 className="mt-4 text-3xl font-bold">Здравейте, {user.name}</h1>
      <p className="mt-3 text-[17px] leading-relaxed text-ink-3">
        Профилът ви на учител{user.subject ? ` по ${user.subject.toLowerCase()}` : ""} е създаден и чака одобрение от администратор. След одобрението ще
        видите групите си и ще можете да нанасяте оценки, присъствия и рецензии.
      </p>
      <dl className="mt-6 grid gap-3 rounded-2xl bg-paper p-5 text-[15px] ring-1 ring-ink/8 sm:grid-cols-2">
        <div>
          <dt className="text-sm text-ink-3">Имейл</dt>
          <dd className="font-semibold">{user.email}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-3">Предмет</dt>
          <dd className="font-semibold">{user.subject ?? "—"}</dd>
        </div>
      </dl>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={() => dispatch({ type: "accountStatus", id: user.id, status: "активен", groupIds: demoGroups })}>Активирай за тест (демо)</Button>
        <Button variant="secondary" onClick={() => dispatch({ type: "logout" })}>
          Изход
        </Button>
      </div>
      <p className="mt-4 text-sm text-ink-3">Можете да одобрите профила и като администратор: „Дневник“ → Администратор → „Акаунти“.</p>
    </div>
  );
}
