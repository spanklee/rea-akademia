"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { Illustration } from "@/components/ui/Illustration";
import { Modal } from "@/components/ui/Modal";
import { COURSES } from "@/data/courses";
import { FUTURE_SUBJECTS } from "@/data/content";
import { uid } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Grade } from "@/types";
import { NOTIFY_EVENT, openNotify, Section } from "./Section";

function subjectTitle(id: string): string {
  if (id === "ai-asistent") return "Асистент „Рея“";
  if (id.startsWith("course:")) return COURSES.find((c) => `course:${c.id}` === id)?.title ?? "Курс";
  return FUTURE_SUBJECTS.find((s) => s.id === id)?.title ?? "Предмет";
}

/** Модален формуляр „Уведоми ме при старт“ — слуша глобалното събитие openNotify(). */
export function NotifyModal() {
  const { dispatch } = useStore();
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const on = (e: Event) => {
      setSubjectId((e as CustomEvent<string>).detail);
      setDone(false);
      setError(null);
    };
    window.addEventListener(NOTIFY_EVENT, on);
    return () => window.removeEventListener(NOTIFY_EVENT, on);
  }, []);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") ?? "").trim();
    const email = String(fd.get("email") ?? "").trim();
    const grade = Number(fd.get("grade")) || undefined;
    if (name.length < 2) return setError("Моля, въведете име.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Моля, въведете валиден имейл.");
    if (!fd.get("consent")) return setError("Нужно е съгласие, за да ви пишем.");
    dispatch({
      type: "waitlist",
      entry: { id: uid("wl"), createdAt: new Date().toISOString(), subjectId: subjectId ?? "", name, email, grade: grade as Grade | undefined },
    });
    setDone(true);
  }

  return (
    <Modal open={subjectId != null} onClose={() => setSubjectId(null)} title={done ? "Записахме ви" : `Уведоми ме при старт: ${subjectId ? subjectTitle(subjectId) : ""}`}>
      {done ? (
        <div className="space-y-4">
          <p className="text-muted">Ще получите имейл веднага щом обявим график и такса. Можете да се отпишете по всяко време.</p>
          <Button onClick={() => setSubjectId(null)}>Готово</Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Име на родител или ученик" htmlFor="nt-name">
            <Input id="nt-name" name="name" autoComplete="name" required />
          </Field>
          <Field label="Имейл" htmlFor="nt-email">
            <Input id="nt-email" name="email" type="email" autoComplete="email" required />
          </Field>
          <Field label="Клас на ученика (по желание)" htmlFor="nt-grade">
            <Select id="nt-grade" name="grade" defaultValue="">
              <option value="">—</option>
              {[1, 2, 3, 4, 5, 6, 7].map((g) => (
                <option key={g} value={g}>
                  {g} клас
                </option>
              ))}
            </Select>
          </Field>
          <label className="flex items-start gap-3 text-sm text-muted">
            <input type="checkbox" name="consent" className="mt-0.5 size-5 accent-violet" />
            Съгласен/съгласна съм „Рея“ да използва имейла ми само за известие при старт на курса.
          </label>
          {error && (
            <p role="alert" className="text-sm font-semibold text-danger">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full">
            Уведоми ме
          </Button>
        </form>
      )}
    </Modal>
  );
}

export function FutureSubjects() {
  const reduce = useReducedMotion();
  const { state } = useStore();
  return (
    <Section level={1}
      id="skoro"
      tone="lilac"
      title="Скоро в „Рея“"
      lead="Подготвяме нови направления. Оставете имейл — ще ви пишем първи, щом обявим групите."
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {FUTURE_SUBJECTS.map((s, i) => {
          const count = state.waitlist.filter((w) => w.subjectId === s.id).length;
          return (
            <motion.article
              key={s.id}
              initial={reduce ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ delay: i * 0.07, duration: 0.5 }}
              className="flex flex-col rounded-3xl bg-card p-6 shadow-soft ring-1 ring-ink/5"
            >
              <div className="mb-4 flex h-28 items-center">
                <Illustration name={s.illustration} className="h-24 w-auto opacity-90" />
              </div>
              <h3 className="text-lg font-bold">{s.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{s.pitch}</p>
              <ul className="mt-3 space-y-1 text-sm text-ink">
                {s.topics.map((t) => (
                  <li key={t} className="flex gap-2">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-lime" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-5">
                <Button variant="secondary" size="sm" className="w-full" onClick={() => openNotify(s.id)}>
                  Уведоми ме при старт
                </Button>
                {count > 0 && <p className="mt-2 text-center text-xs text-muted">Записани сте за известие ({count})</p>}
              </div>
            </motion.article>
          );
        })}
      </div>
    </Section>
  );
}
