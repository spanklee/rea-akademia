"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { ACADEMY } from "@/data/academy";
import { uid } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Section } from "./Section";

function MapCard() {
  const a = ACADEMY.address;
  return (
    <a
      href={a.mapsUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative block overflow-hidden rounded-3xl bg-mint-soft shadow-soft ring-1 ring-ink/5"
      aria-label="Отвори местоположението в Google Maps"
    >
      {/* Схематична карта на района (без външни заявки) */}
      <svg viewBox="0 0 600 380" className="block h-auto w-full" aria-hidden>
        <rect width="600" height="380" fill="#e4f5e8" />
        <path d="M0 250 C 120 230, 220 280, 360 240 S 560 200, 600 210 L600 380 L0 380Z" fill="#d3eedb" />
        <ellipse cx="470" cy="300" rx="110" ry="60" fill="#c5e7cf" />
        <g stroke="#fff" strokeLinecap="round">
          <path d="M-10 120 L620 70" strokeWidth="22" />
          <path d="M140 -10 L210 400" strokeWidth="16" />
          <path d="M380 -10 L330 400" strokeWidth="12" />
          <path d="M0 300 L600 330" strokeWidth="10" />
          <path d="M210 200 L600 170" strokeWidth="8" />
        </g>
        <g stroke="#c3bff2" strokeWidth="2" strokeDasharray="6 6" fill="none">
          <path d="M-10 120 L620 70" />
        </g>
        <g fill="#ffffff" opacity=".9">
          <rect x="230" y="125" width="70" height="55" rx="6" />
          <rect x="240" y="215" width="70" height="60" rx="6" />
          <rect x="400" y="100" width="80" height="50" rx="6" />
          <rect x="40" y="150" width="80" height="70" rx="6" />
        </g>
        <g transform="translate(272 196)">
          <circle r="42" fill="#5354a3" opacity=".12">
            <animate attributeName="r" values="26;46;26" dur="3s" repeatCount="indefinite" />
          </circle>
          <path d="M0 0 C -16 -18 -18 -26 -18 -34 A18 18 0 1 1 18 -34 C 18 -26 16 -18 0 0Z" fill="#5354a3" />
          <circle cy="-34" r="7" fill="#b9d660" />
        </g>
      </svg>
      <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-3 shadow-soft backdrop-blur">
        <span className="text-sm font-semibold">
          {a.district}, {a.street}
        </span>
        <span className="text-sm font-bold text-violet group-hover:underline">Отвори в Google Maps →</span>
      </div>
    </a>
  );
}

function ConsultationForm() {
  const { dispatch } = useStore();
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") ?? "").trim();
    const phone = String(fd.get("phone") ?? "").trim();
    const email = String(fd.get("email") ?? "").trim();
    if (name.length < 2 || phone.replace(/\D/g, "").length < 9) return setErr("Въведете име и телефон.");
    dispatch({
      type: "waitlist",
      entry: {
        id: uid("kons"),
        createdAt: new Date().toISOString(),
        subjectId: `konsultacia:${String(fd.get("topic"))}`,
        name: `${name} · ${phone}${fd.get("note") ? ` · ${String(fd.get("note"))}` : ""}`,
        email: email || "—",
        grade: (Number(fd.get("grade")) || undefined) as never,
      },
    });
    setSent(true);
  }

  if (sent)
    return (
      <div className="rounded-3xl bg-white p-6 shadow-soft">
        <p className="text-lg font-bold">Благодарим! Ще ви се обадим.</p>
        <p className="mt-2 text-muted">Обаждаме се в работно време: {ACADEMY.hours}</p>
        <Button variant="ghost" className="mt-3" onClick={() => setSent(false)}>
          Нова заявка
        </Button>
      </div>
    );

  return (
    <form id="konsultacia" onSubmit={submit} noValidate className="scroll-mt-28 space-y-4 rounded-3xl bg-white p-6 shadow-soft ring-1 ring-ink/5">
      <div>
        <h3 className="text-lg font-bold">Безплатна консултация</h3>
        <p className="text-sm text-muted">20 минути разговор: ниво на ученика, подходящ курс и план до изпита.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Име" htmlFor="ko-name">
          <Input id="ko-name" name="name" autoComplete="name" />
        </Field>
        <Field label="Телефон" htmlFor="ko-phone">
          <Input id="ko-phone" name="phone" type="tel" autoComplete="tel" />
        </Field>
        <Field label="Имейл (по желание)" htmlFor="ko-email">
          <Input id="ko-email" name="email" type="email" autoComplete="email" />
        </Field>
        <Field label="Клас" htmlFor="ko-grade">
          <Select id="ko-grade" name="grade" defaultValue="">
            <option value="">—</option>
            {[1, 2, 3, 4, 5, 6, 7].map((g) => (
              <option key={g} value={g}>
                {g} клас
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Тема" htmlFor="ko-topic">
        <Select id="ko-topic" name="topic" defaultValue="Математика">
          <option>Математика</option>
          <option>Български език</option>
          <option>Пробни изпити</option>
          <option>Летни курсове</option>
        </Select>
      </Field>
      <Field label="Бележка (по желание)" htmlFor="ko-note">
        <Textarea id="ko-note" name="note" rows={2} />
      </Field>
      {err && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {err}
        </p>
      )}
      <Button type="submit" className="w-full">
        Заяви консултация
      </Button>
    </form>
  );
}

export function Contacts() {
  const a = ACADEMY.address;
  return (
    <Section level={1} id="kontakti" tone="white" title="Контакти" lead="Учебният център е на етаж 2, с вход вдясно на магазин „Мини март“. Обадете се или заявете безплатна консултация.">
      <div className="grid gap-8 lg:grid-cols-[1.1fr_.9fr]">
        <div className="space-y-6">
          <MapCard />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl bg-paper p-5 ring-1 ring-ink/5">
              <p className="text-sm font-semibold text-muted">Адрес</p>
              <p className="mt-1 font-semibold">
                {a.city}, {a.district}, {a.postcode}
              </p>
              <p>{a.street}</p>
              <p className="mt-1 text-sm text-muted">{a.hint}</p>
            </div>
            <div className="rounded-3xl bg-paper p-5 ring-1 ring-ink/5">
              <p className="text-sm font-semibold text-muted">Работно време</p>
              <p className="mt-1 font-semibold">{ACADEMY.hours}</p>
              <p className="mt-3 text-sm font-semibold text-muted">Имейл</p>
              <a href={`mailto:${ACADEMY.email}`} className="font-semibold text-violet underline">
                {ACADEMY.email}
              </a>
            </div>
            {ACADEMY.phones.map((p) => (
              <div key={p.tel} className="rounded-3xl bg-paper p-5 ring-1 ring-ink/5">
                <p className="text-sm font-semibold text-muted">{p.label}</p>
                <a href={`tel:${p.tel}`} className="num mt-1 block text-xl font-bold text-violet">
                  {p.value}
                </a>
              </div>
            ))}
          </div>
        </div>
        <ConsultationForm />
      </div>
    </Section>
  );
}
