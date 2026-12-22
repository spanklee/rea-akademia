"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { ACADEMY } from "@/data/academy";
import { COURSES } from "@/data/courses";
import { EXAM_PACKAGES } from "@/data/exams";
import { cn, formatMoney } from "@/lib/format";
import { href } from "@/lib/paths";
import { priceRange } from "@/lib/catalog";
import { Section } from "./Section";

const single = EXAM_PACKAGES[0]?.price ?? 1;
const group7 = COURSES.find((c) => c.id === "math-7-nvo-group");
const indiv = COURSES.find((c) => c.id === "math-7-individual");
const summer = COURSES.find((c) => c.id === "math-summer-group");

type Cell = string | boolean;
const PLANS: { name: string; price: string; unit: string; accent: string; rows: Cell[] }[] = [
  {
    name: "Групов курс",
    price: formatMoney(group7 ? (priceRange(group7)?.min ?? null) : null),
    unit: "на месец · 7 клас",
    accent: "bg-violet text-on-violet",
    rows: ["4 учебни часа × 4 пъти месечно", true, "Фиксиран — неделя", "До 7-мо число на месеца", "Системна подготовка за НВО"],
  },
  {
    name: "Индивидуални уроци",
    price: formatMoney(indiv ? (priceRange(indiv)?.min ?? null) : null),
    unit: "на урок · 45 мин",
    accent: "bg-lime text-on-lime",
    rows: ["По договаряне", false, "Гъвкав — по договаряне", "Преди урока", "Наваксване и конкретни теми"],
  },
  {
    name: "Летен курс",
    price: `от ${formatMoney(summer ? (priceRange(summer)?.min ?? null) : null)}`,
    unit: "на месец · 2, 3, 6 клас",
    accent: "bg-mint text-on-lime",
    rows: ["2–3 занятия седмично × 3 уч. часа", true, "Фиксиран — юли или август", "Авансово", "Състезания и въвеждане за изпит"],
  },
];
const ROW_LABELS = ["Обем", "Учебни материали включени", "График", "Плащане", "Подходящо за"];

export function Packages() {
  const [count, setCount] = useState(3);
  const pkg = EXAM_PACKAGES.find((p) => p.count === count)!;
  const full = single * count;
  const save = full - pkg.price;
  const per = pkg.price / count;

  return (
    <Section level={1}
      id="paketi"
      title="Абонаменти и пакети"
      lead={`Всички цени са в евро и се плащат по банков път към ${ACADEMY.company}.`}
    >
      {/* Сравнителна таблица */}
      <div className="overflow-x-auto rounded-3xl bg-card shadow-soft ring-1 ring-ink/5">
        <table className="w-full min-w-[720px] border-collapse text-left">
          <caption className="sr-only">Сравнение на форматите на обучение</caption>
          <thead>
            <tr>
              <th scope="col" className="w-48 p-5 align-bottom text-sm font-semibold text-muted">
                Формат
              </th>
              {PLANS.map((p) => (
                <th key={p.name} scope="col" className="p-5 align-top">
                  <span className={cn("inline-block rounded-full px-3 py-1 text-xs font-bold", p.accent)}>{p.name}</span>
                  <p className="num mt-3 text-3xl font-bold text-ink">{p.price}</p>
                  <p className="text-sm font-normal text-muted">{p.unit}</p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROW_LABELS.map((label, r) => (
              <tr key={label} className="border-t border-line">
                <th scope="row" className="p-5 text-sm font-semibold text-ink">
                  {label}
                </th>
                {PLANS.map((p) => {
                  const v = p.rows[r];
                  return (
                    <td key={p.name} className="p-5 text-[15px] text-ink">
                      {typeof v === "boolean" ? (
                        v ? (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-ok">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                              <path d="M5 12l5 5L20 7" />
                            </svg>
                            Да
                          </span>
                        ) : (
                          <span className="text-muted">Не са нужни</span>
                        )
                      ) : (
                        v
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Калкулатор за пакети пробни изпити */}
      <div className="mt-10 grid gap-6 rounded-3xl bg-night p-6 text-white shadow-lift sm:p-8 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <h3 className="text-xl font-bold">Пакет пробни изпити</h3>
          <p className="mt-2 max-w-md text-on-dark-muted">Изберете брой изпити — колкото повече, толкова по-ниска цена на изпит.</p>
          <div className="mt-6 grid grid-cols-6 gap-2" role="radiogroup" aria-label="Брой изпити">
            {EXAM_PACKAGES.map((p) => (
              <button
                key={p.count}
                role="radio"
                aria-checked={count === p.count}
                onClick={() => setCount(p.count)}
                className={cn(
                  "num min-h-12 rounded-2xl text-lg font-bold transition-colors",
                  count === p.count ? "bg-lime text-on-lime" : "bg-night-2 text-white hover:bg-night-3",
                )}
              >
                {p.count}
              </button>
            ))}
          </div>
          <div className="mt-6 space-y-2" aria-hidden>
            {EXAM_PACKAGES.map((p) => (
              <div key={p.count} className="flex items-center gap-3 text-sm">
                <span className="num w-16 text-on-dark-muted">{p.count} изп.</span>
                <div className="h-2.5 flex-1 rounded-full bg-night-2">
                  <motion.div
                    className={cn("h-full rounded-full", p.count === count ? "bg-lime" : "bg-lavender")}
                    initial={false}
                    animate={{ width: `${(p.price / p.count / single) * 100}%` }}
                  />
                </div>
                <span className="num w-20 text-right">{formatMoney(Math.round((p.price / p.count) * 100) / 100)}</span>
              </div>
            ))}
            <p className="pt-1 text-xs text-on-dark-muted">Цена на един изпит в пакета</p>
          </div>
        </div>
        <div className="flex flex-col justify-between rounded-2xl bg-night-2 p-6 ring-1 ring-white/10">
          <div>
            <p className="text-sm text-on-dark-muted">Обща сума</p>
            <motion.p key={pkg.price} initial={{ y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="num text-5xl font-bold">
              {formatMoney(pkg.price)}
            </motion.p>
            <dl className="mt-5 space-y-2 text-[15px]">
              <div className="flex justify-between">
                <dt className="text-on-dark-muted">На изпит</dt>
                <dd className="num font-semibold">{formatMoney(Math.round(per * 100) / 100)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-on-dark-muted">Спестявате</dt>
                <dd className="num font-semibold text-lime">
                  {save > 0 ? `${formatMoney(save)} (${Math.round((save / full) * 100)}%)` : "—"}
                </dd>
              </div>
            </dl>
          </div>
          <a href={href("/zapisvane", { query: { pack: count } })} className="mt-6 inline-flex min-h-12 items-center justify-center rounded-full bg-lime font-semibold text-on-lime hover:bg-lime-press">
            Запиши се за пакет
          </a>
        </div>
      </div>
    </Section>
  );
}
