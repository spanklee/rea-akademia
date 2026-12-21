"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useId, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { Illustration } from "@/components/ui/Illustration";
import { Modal } from "@/components/ui/Modal";
import { FAQ } from "@/data/content";
import { cn, formatDateTime, uid } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Section } from "./Section";

function FaqRow({ q, a }: { q: string; a: string[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="border-b border-line last:border-0">
      <h3>
        <button
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((v) => !v)}
          className="flex min-h-16 w-full items-center justify-between gap-4 py-4 text-left text-[17px] font-semibold hover:text-violet"
        >
          {q}
          <span className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-lilac text-violet transition-transform", open && "rotate-45")} aria-hidden>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div id={id} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="space-y-2 pb-5 pr-12 leading-relaxed text-muted">
              {a.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Stars({ n }: { n: number }) {
  return (
    <span className="flex gap-0.5 text-lime" aria-label={`${n} от 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} width="16" height="16" viewBox="0 0 24 24" fill={i < n ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" aria-hidden>
          <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
        </svg>
      ))}
    </span>
  );
}

export function FaqReviews() {
  const { state, dispatch } = useStore();
  const published = state.reviews.filter((r) => r.status === "публикуван");
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5>(5);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const author = String(fd.get("author") ?? "").trim();
    const text = String(fd.get("text") ?? "").trim();
    if (author.length < 2 || text.length < 20) return setErr("Въведете име и отзив поне 20 знака.");
    dispatch({
      type: "review",
      review: {
        id: uid("rv"),
        createdAt: new Date().toISOString(),
        author,
        relation: String(fd.get("relation")) === "ученик" ? "ученик" : "родител",
        course: String(fd.get("course") ?? ""),
        text,
        rating,
        status: "чака",
      },
    });
    setSent(true);
  }

  return (
    <Section level={1} id="vaprosi" title="Въпроси и отзиви" lead="Най-честите въпроси от родители — и мнения, публикувани след проверка от екипа.">
      <div className="grid gap-10 lg:grid-cols-[1.15fr_.85fr]">
        <div className="rounded-3xl bg-white px-6 shadow-soft ring-1 ring-ink/5 sm:px-8">
          {FAQ.map((f) => (
            <FaqRow key={f.q} q={f.q} a={f.a} />
          ))}
        </div>

        <div id="otzivi" className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-xl font-bold">Отзиви</h3>
            <Badge tone="gray">Модерирани</Badge>
          </div>
          {published.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-3xl bg-lilac p-8 text-center">
              <Illustration name="arcs" className="h-24 w-auto" />
              <p className="mt-4 font-semibold">Все още няма публикувани отзиви.</p>
              <p className="mt-1 text-sm text-muted">Всеки отзив се публикува след проверка от администратор.</p>
            </div>
          ) : (
            <ul className="space-y-4">
              {published.map((r) => (
                <li key={r.id} className="rounded-3xl bg-white p-5 shadow-soft ring-1 ring-ink/5">
                  <div className="flex items-center justify-between gap-2">
                    <Stars n={r.rating} />
                    <span className="text-xs text-muted">{formatDateTime(r.createdAt)}</span>
                  </div>
                  <p className="mt-3 leading-relaxed">{r.text}</p>
                  <p className="mt-3 text-sm font-semibold text-muted">
                    {r.author}, {r.relation}
                    {r.course && ` · ${r.course}`}
                    {r.isTest && " · тестов запис"}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <Button
            variant="secondary"
            onClick={() => {
              setOpen(true);
              setSent(false);
              setErr(null);
            }}
          >
            Напиши отзив
          </Button>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={sent ? "Благодарим за отзива" : "Вашият отзив"}>
        {sent ? (
          <div className="space-y-4">
            <p className="text-muted">Отзивът е изпратен за модерация и ще се появи след одобрение от администратор.</p>
            <Button onClick={() => setOpen(false)}>Затвори</Button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Име" htmlFor="rv-author">
                <Input id="rv-author" name="author" autoComplete="name" />
              </Field>
              <Field label="Аз съм" htmlFor="rv-rel">
                <Select id="rv-rel" name="relation" defaultValue="родител">
                  <option value="родител">Родител</option>
                  <option value="ученик">Ученик</option>
                </Select>
              </Field>
            </div>
            <Field label="Курс (по желание)" htmlFor="rv-course" hint="Напр. 01-07">
              <Input id="rv-course" name="course" />
            </Field>
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold">Оценка</legend>
              <div className="flex gap-1">
                {([1, 2, 3, 4, 5] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={rating === n}
                    aria-label={`${n} звезди`}
                    onClick={() => setRating(n)}
                    className={cn("grid size-11 place-items-center rounded-xl", n <= rating ? "text-[#9fbd3f]" : "text-ink/20")}
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                      <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
                    </svg>
                  </button>
                ))}
              </div>
            </fieldset>
            <Field label="Отзив" htmlFor="rv-text">
              <Textarea id="rv-text" name="text" rows={4} />
            </Field>
            {err && (
              <p role="alert" className="text-sm font-semibold text-danger">
                {err}
              </p>
            )}
            <Button type="submit" className="w-full">
              Изпрати за модерация
            </Button>
          </form>
        )}
      </Modal>
    </Section>
  );
}
