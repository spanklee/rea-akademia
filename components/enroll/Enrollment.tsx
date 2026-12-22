"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { AppLink } from "@/components/ui/AppLink";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { Field, Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Section } from "@/components/site/Section";
import { PaymentNextStep } from "./PaymentNextStep";
import { ACADEMY } from "@/data/academy";
import { EXAM_PACKAGES } from "@/data/exams";
import { allCatalog, lookupCode, quote } from "@/lib/catalog";
import { cn, formatBytes, formatMoney } from "@/lib/format";
import { asset, href, IS_PREVIEW, readEnrollHandoff } from "@/lib/paths";
import { useAssetAvailable } from "@/lib/useAssetAvailable";
import { PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL, startCardCheckout, verifyCheckout } from "@/lib/payments";
import { bankDetailsText, paymentReference, requestNumber } from "@/lib/reference";
import { STORAGE_MODE, uploadDocument, validateFile } from "@/lib/storage";
import { useStore } from "@/lib/store";
import type { DocKind, EnrollmentRequest, Grade, PaymentMethod, UploadedDoc } from "@/types";

const STEPS = [
  { n: 1, title: "Курс и ученик", text: "Код на курса и данни за контакт." },
  { n: 2, title: "Плащане", text: "Банков превод или карта." },
  { n: 3, title: "Документи", text: "Заявление, декларация и платежно." },
] as const;

interface Form {
  code: string;
  studentName: string;
  studentGrade: string;
  parentName: string;
  email: string;
  phone: string;
  examCount: number;
}

const EMPTY: Form = { code: "", studentName: "", studentGrade: "", parentName: "", email: "", phone: "", examCount: 1 };

interface DocSpec {
  kind: DocKind;
  label: string;
  hint: string;
  template?: { label: string; href: string };
  /** Платежното е нужно само при банков превод. */
  bankOnly?: boolean;
}

const DOCS: DocSpec[] = [
  { kind: "заявление", label: "Заявление", hint: "Попълнено и подписано", template: ACADEMY.documents.application },
  { kind: "декларация", label: "Декларация по GDPR", hint: "Съгласие за обработка на лични данни", template: ACADEMY.documents.gdpr },
  { kind: "платежно", label: "Платежно нареждане", hint: "Копие или екранна снимка от банката", bankOnly: true },
];

type Errors = Partial<Record<keyof Form | "docs" | "gdpr" | "pay", string>>;

function validateStep1(f: Form): Errors {
  const e: Errors = {};
  if (!lookupCode(f.code)) e.code = "Няма активен курс с този код. Изберете от списъка.";
  if (f.studentName.trim().split(/\s+/).length < 2) e.studentName = "Въведете име и фамилия на ученика.";
  if (!f.studentGrade) e.studentGrade = "Изберете клас.";
  if (f.parentName.trim().length < 3) e.parentName = "Въведете име на родител/настойник.";
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = "Невалиден имейл.";
  if (f.phone.replace(/\D/g, "").length < 9) e.phone = "Въведете телефон (поне 9 цифри).";
  return e;
}

export function Enrollment() {
  const reduce = useReducedMotion();
  const { state, dispatch, ready } = useStore();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [method, setMethod] = useState<PaymentMethod>("bank");
  const [paid, setPaid] = useState(false);
  const [files, setFiles] = useState<Partial<Record<DocKind, File>>>({});
  const [fileErr, setFileErr] = useState<Partial<Record<DocKind, string>>>({});
  const [progress, setProgress] = useState<Partial<Record<DocKind, number>>>({});
  const [gdpr, setGdpr] = useState(false);
  const [busy, setBusy] = useState<false | "upload" | "checkout">(false);
  const [doneId, setDoneId] = useState<string | null>(null);
  const [mockPay, setMockPay] = useState<{ id: string; amount: number | null; reason: "preview" | "unconfigured" } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const done = doneId ? state.enrollments.find((e) => e.id === doneId) ?? null : null;

  // Предварително попълване от ?code=…&pack=… (или резервния канал в sessionStorage).
  useEffect(() => {
    const { code, pack } = readEnrollHandoff();
    // Еднократно четене на външен източник (URL/sessionStorage) след хидратация — не може при статичния рендер.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (code || pack) setForm((f) => ({ ...f, code: code ?? f.code, examCount: pack ?? f.examCount }));
  }, []);

  // Връщане от Stripe Checkout: ?checkout=success|cancel&req=…&session_id=…
  const handledReturn = useRef(false);
  useEffect(() => {
    if (!ready || handledReturn.current) return;
    const sp = new URLSearchParams(window.location.search);
    const checkout = sp.get("checkout");
    const req = sp.get("req");
    if (!checkout || !req) return;
    handledReturn.current = true;
    const exists = state.enrollments.some((e) => e.id === req);
    /* eslint-disable react-hooks/set-state-in-effect -- еднократна обработка на връщането от Stripe (URL параметри) */
    if (checkout === "success") {
      const sessionId = sp.get("session_id") ?? undefined;
      if (exists) {
        dispatch({ type: "payment", id: req, status: "в_проверка", sessionId });
        setDoneId(req);
        if (sessionId) verifyCheckout(sessionId).then((status) => dispatch({ type: "payment", id: req, status, sessionId }));
      }
      setNotice("Върнахте се от платежния оператор. Плащането е в проверка — не плащайте повторно; статусът се обновява автоматично по-долу.");
    } else {
      if (exists) setDoneId(req);
      setNotice("Плащането с карта беше прекъснато. Заявката е запазена — можете да опитате отново или да платите по банков път.");
    }
    /* eslint-enable react-hooks/set-state-in-effect */
    window.history.replaceState(null, "", window.location.pathname);
  }, [ready, state.enrollments, dispatch]);

  // При смяна на стъпката връщаме картата в изгледа (под хедъра).
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    document.getElementById("zapisvane-card")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, [step, doneId, reduce]);

  // Сумата идва от lib/catalog.ts (quote) — същата функция ползва и /api/checkout.
  const q = useMemo(() => quote(form.code, form.examCount), [form.code, form.examCount]);
  const item = q?.item;
  const isExam = item?.kind === "пробен изпит";
  const amount = q?.amount ?? null;
  const reference = item ? paymentReference(item.code, form.studentName || "Име Фамилия") : "";
  const catalog = allCatalog();
  const docs = DOCS.filter((d) => method === "bank" || !d.bankOnly);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  function next() {
    if (step === 1) {
      const e = validateStep1(form);
      setErrors(e);
      if (Object.keys(e).length) return;
    }
    if (step === 2 && method === "bank" && !paid) {
      setErrors({ pay: "Потвърдете, че сте наредили превода, за да продължите." });
      return;
    }
    if (step === 2 && amount == null) {
      setErrors({ pay: "Сумата за този курс още не е обявена." });
      return;
    }
    setErrors({});
    setStep((s) => Math.min(3, s + 1));
  }

  function pickFile(kind: DocKind, file: File | undefined) {
    if (!file) return;
    const err = validateFile(file);
    setFileErr((x) => ({ ...x, [kind]: err ?? undefined }));
    if (!err) setFiles((x) => ({ ...x, [kind]: file }));
  }

  async function submit() {
    const missing = docs.filter((d) => !files[d.kind]);
    const e: Errors = {};
    if (missing.length) e.docs = `Липсва: ${missing.map((m) => m.label).join(", ")}.`;
    if (!gdpr) e.gdpr = "Необходимо е съгласие с декларацията за лични данни.";
    setErrors(e);
    if (Object.keys(e).length || !item) return;

    setBusy("upload");
    const id = requestNumber();
    try {
      const uploaded: UploadedDoc[] = [];
      for (const d of docs) {
        const f = files[d.kind]!;
        const res = await uploadDocument(id, d.kind, f, (p) => setProgress((x) => ({ ...x, [d.kind]: p })));
        uploaded.push({ kind: d.kind, fileName: f.name, size: f.size, storagePath: res.path, status: "получен" });
      }
      const req: EnrollmentRequest = {
        id,
        createdAt: new Date().toISOString(),
        courseCode: item.code,
        courseTitle: isExam ? `${item.title} — пакет ${form.examCount} изп.` : item.title,
        studentName: form.studentName.trim(),
        studentGrade: Number(form.studentGrade) as Grade,
        parentName: form.parentName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        amount,
        examPack: isExam ? form.examCount : undefined,
        paymentReference: paymentReference(item.code, form.studentName),
        gdprConsent: true,
        paymentMethod: method,
        // Банков превод: платежното е приложено и чака сверка. Карта: мястото е резервирано до плащането.
        paymentStatus: method === "bank" ? "в_проверка" : "очаква",
        docs: uploaded,
        status: "нова",
      };
      dispatch({ type: "enroll", request: req });

      if (method === "card") {
        setBusy("checkout");
        const start = await startCardCheckout({
          requestId: id,
          code: item.code,
          pack: isExam ? form.examCount : undefined,
          email: req.email,
          studentName: req.studentName,
        });
        if (start.kind === "redirect") {
          dispatch({ type: "payment", id, status: "очаква", sessionId: start.sessionId });
          // Кратка пауза, за да се запише заявката локално преди пренасочването.
          await new Promise((r) => setTimeout(r, 250));
          window.location.assign(start.url);
          return;
        }
        setMockPay({ id, amount, reason: start.reason });
      }
      setDoneId(id);
    } catch (err) {
      setErrors({ docs: err instanceof Error ? err.message : "Възникна грешка. Опитайте отново." });
    } finally {
      setBusy(false);
    }
  }

  function restart() {
    setDoneId(null);
    setNotice(null);
    setStep(1);
    setForm(EMPTY);
    setFiles({});
    setProgress({});
    setPaid(false);
    setGdpr(false);
    setMethod("bank");
  }

  const anim = reduce ? {} : { initial: { opacity: 0, x: 24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -24 } };

  return (
    <Section
      level={1}
      id="zapisvane"
      tone="mint"
      title="Записване в три стъпки"
      lead={`Регистрацията за учебната година е ${ACADEMY.rules.regularRegistration}, за летните курсове — ${ACADEMY.rules.summerRegistration}. Документите се подават еднократно.`}
    >
      {/* Стъпки — реални UI карти вместо сивите wireframes */}
      <ol className="mb-8 grid gap-3 sm:grid-cols-3">
        {STEPS.map((s) => {
          const st = done ? "done" : s.n < step ? "done" : s.n === step ? "current" : "todo";
          return (
            <li
              key={s.n}
              aria-current={st === "current" ? "step" : undefined}
              className={cn(
                "flex items-start gap-4 rounded-3xl bg-card p-5 transition-all",
                st === "current" ? "shadow-lift ring-2 ring-violet" : st === "done" ? "shadow-soft ring-1 ring-ok/30" : "ring-1 ring-ink/10",
              )}
            >
              <span
                className={cn(
                  "num grid size-11 shrink-0 place-items-center rounded-2xl text-lg font-bold",
                  st === "done" ? "bg-ok text-white" : st === "current" ? "bg-violet text-on-violet" : "bg-lilac text-violet-deep",
                )}
              >
                {st === "done" ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
                    <path d="M5 12l5 5L20 7" />
                  </svg>
                ) : (
                  s.n
                )}
              </span>
              <div>
                <p className="font-bold text-ink">{s.title}</p>
                <p className="text-sm text-ink-3">{s.n === 3 && method === "card" ? "Заявление и декларация." : s.text}</p>
              </div>
            </li>
          );
        })}
      </ol>

      {notice && (
        <div role="status" className="mb-6 rounded-2xl bg-card p-4 text-[15px] font-semibold text-ink shadow-soft ring-1 ring-violet/20">
          {notice}
        </div>
      )}

      <div id="zapisvane-card" className="scroll-mt-28 overflow-hidden rounded-[28px] bg-card shadow-lift ring-1 ring-ink/8">
        <AnimatePresence mode="wait">
          {done ? (
            <motion.div key="done" {...anim} className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_.8fr]">
              <div>
                <Badge tone="ok">Заявката е подадена</Badge>
                <h2 className="mt-4 text-3xl font-bold">
                  Номер на заявката: <span className="num text-violet-deep">{done.id}</span>
                </h2>
                <p className="mt-3 max-w-lg text-ink-3">
                  Изпратихме потвърждение на <strong className="text-ink">{done.email}</strong>. Ще проверим документите и плащането и ще ви
                  уведомим за включването в група.
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <Badge tone="gray">{PAYMENT_METHOD_LABEL[done.paymentMethod]}</Badge>
                  <Badge tone={done.paymentStatus === "платено" ? "ok" : done.paymentStatus === "очаква" ? "amber" : "violet"}>
                    {PAYMENT_STATUS_LABEL[done.paymentStatus]}
                  </Badge>
                  {done.paymentMock && <Badge tone="amber">демо/mock плащане</Badge>}
                </div>
                <PaymentNextStep r={done} />
                {done.paymentMethod === "card" && done.paymentStatus === "очаква" && (
                  <Button
                    className="mt-4"
                    variant="secondary"
                    onClick={async () => {
                      setBusy("checkout");
                      try {
                        const start = await startCardCheckout({ requestId: done.id, code: done.courseCode, pack: done.examPack, email: done.email, studentName: done.studentName });
                        if (start.kind === "redirect") window.location.assign(start.url);
                        else setMockPay({ id: done.id, amount: done.amount, reason: start.reason });
                      } catch (err) {
                        setNotice(err instanceof Error ? err.message : "Неуспешно иницииране на плащането.");
                      } finally {
                        setBusy(false);
                      }
                    }}
                    disabled={!!busy}
                  >
                    Плати с карта
                  </Button>
                )}
                <div className="mt-6 flex flex-wrap gap-3">
                  <AppLink href={href("/portal")} className="inline-flex min-h-11 items-center rounded-full bg-violet px-5 font-semibold text-on-violet shadow-soft hover:bg-violet-press">
                    Отвори „Дневник“
                  </AppLink>
                  <Button variant="secondary" onClick={restart}>
                    Ново записване
                  </Button>
                </div>
                {STORAGE_MODE === "mock" && (
                  <p className="mt-5 text-sm text-ink-3">Демо режим: файловете не напускат браузъра. С ключове за Supabase се качват в Storage.</p>
                )}
              </div>
              <dl className="space-y-3 rounded-3xl bg-paper p-6 text-[15px] ring-1 ring-ink/8">
                {[
                  ["Курс", `${done.courseCode} — ${done.courseTitle}`],
                  ["Ученик", `${done.studentName}, ${done.studentGrade} клас`],
                  ["Сума", formatMoney(done.amount)],
                  ["Основание", done.paymentReference],
                  ["Документи", done.docs.map((d) => d.fileName).join(", ")],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-sm text-ink-3">{k}</dt>
                    <dd className="num break-words font-semibold text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            </motion.div>
          ) : step === 1 ? (
            <motion.div key="s1" {...anim} className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_.85fr]">
              <div className="space-y-5">
                <Field label="Код на курса" htmlFor="en-code" error={errors.code} hint="Кодът е посочен при всеки курс, напр. 01-07 или 4-1-ПИ-О.">
                  <Input
                    id="en-code"
                    list="en-codes"
                    value={form.code}
                    onChange={(e) => set("code", e.target.value)}
                    aria-invalid={!!errors.code}
                    placeholder="01-07"
                    className="num text-lg font-bold tracking-wide"
                    autoComplete="off"
                  />
                  <datalist id="en-codes">
                    {catalog.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.title}
                      </option>
                    ))}
                  </datalist>
                </Field>
                <div className="grid gap-5 sm:grid-cols-[1fr_9rem]">
                  <Field label="Име и фамилия на ученика" htmlFor="en-student" error={errors.studentName}>
                    <Input id="en-student" value={form.studentName} onChange={(e) => set("studentName", e.target.value)} aria-invalid={!!errors.studentName} />
                  </Field>
                  <Field label="Клас" htmlFor="en-grade" error={errors.studentGrade}>
                    <Select id="en-grade" value={form.studentGrade} onChange={(e) => set("studentGrade", e.target.value)} aria-invalid={!!errors.studentGrade}>
                      <option value="">—</option>
                      {[1, 2, 3, 4, 5, 6, 7].map((g) => (
                        <option key={g} value={g}>
                          {g} клас
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <Field label="Родител / настойник" htmlFor="en-parent" error={errors.parentName}>
                  <Input id="en-parent" autoComplete="name" value={form.parentName} onChange={(e) => set("parentName", e.target.value)} aria-invalid={!!errors.parentName} />
                </Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Имейл" htmlFor="en-email" error={errors.email} hint="Тук ще получите графика и потвърждението.">
                    <Input id="en-email" type="email" autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} aria-invalid={!!errors.email} />
                  </Field>
                  <Field label="Телефон" htmlFor="en-phone" error={errors.phone}>
                    <Input id="en-phone" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} aria-invalid={!!errors.phone} />
                  </Field>
                </div>
              </div>

              <div className="space-y-4">
                <div className={cn("rounded-3xl p-6 transition-colors", item ? "bg-lilac ring-1 ring-violet/15" : "border-2 border-dashed border-ink/15 bg-paper")} aria-live="polite">
                  {item ? (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone={isExam ? "lime" : "violet"}>{item.kind}</Badge>
                        <span className="num rounded-lg bg-card px-2.5 py-1 text-sm font-bold text-violet-deep">{item.code}</span>
                      </div>
                      <p className="mt-4 text-lg font-bold leading-snug text-ink">{item.title}</p>
                      <p className="mt-1 text-sm text-ink-3">{item.detail}</p>
                      {isExam && (
                        <div className="mt-5">
                          <p className="mb-2 text-sm font-semibold text-ink">Пакет изпити</p>
                          <div className="grid grid-cols-6 gap-1.5" role="radiogroup" aria-label="Брой изпити в пакета">
                            {EXAM_PACKAGES.map((p) => (
                              <button
                                key={p.count}
                                role="radio"
                                aria-checked={form.examCount === p.count}
                                onClick={() => set("examCount", p.count)}
                                className={cn(
                                  "num min-h-11 rounded-xl text-sm font-bold",
                                  form.examCount === p.count ? "bg-violet text-on-violet" : "bg-card text-violet-deep ring-1 ring-violet/25",
                                )}
                              >
                                {p.count}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      <p className="num mt-5 text-3xl font-bold text-ink">{formatMoney(amount)}</p>
                      <p className="text-sm text-ink-3">{isExam ? `за ${form.examCount} изпит(а)` : `първо плащане (на ${item.unit})`}</p>
                    </>
                  ) : (
                    <p className="text-ink-3">Въведете или изберете код — тук ще видите курса, графика и сумата за плащане.</p>
                  )}
                </div>
                <p className="text-sm text-ink-3">
                  Нямате код? Вижте{" "}
                  <AppLink className="font-semibold text-violet-deep underline" href={href("/kursove")}>
                    курсовете
                  </AppLink>{" "}
                  или{" "}
                  <AppLink className="font-semibold text-violet-deep underline" href={href("/probni-izpiti")}>
                    пробните изпити
                  </AppLink>
                  .
                </p>
              </div>
            </motion.div>
          ) : step === 2 ? (
            <motion.div key="s2" {...anim} className="p-6 sm:p-10">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold">Метод на плащане</h2>
                  <p className="text-ink-3">
                    Сума: <span className="num font-bold text-ink">{formatMoney(amount)}</span>
                  </p>
                </div>
                <div role="radiogroup" aria-label="Метод на плащане" className="inline-flex rounded-full bg-lilac p-1">
                  {(["bank", "card"] as PaymentMethod[]).map((m) => (
                    <button
                      key={m}
                      role="radio"
                      aria-checked={method === m}
                      onClick={() => {
                        setMethod(m);
                        setErrors({});
                      }}
                      className={cn("min-h-11 rounded-full px-5 text-[15px] font-semibold", method === m ? "bg-card text-violet-deep shadow-soft" : "text-ink-3 hover:text-violet-deep")}
                    >
                      {PAYMENT_METHOD_LABEL[m]}
                    </button>
                  ))}
                </div>
              </div>

              {method === "bank" ? (
                <div className="grid gap-8 lg:grid-cols-2">
                  <div>
                    <p className="text-ink-3">Таксата се плаща авансово, преди регистрацията. Използвайте точно това основание:</p>
                    <div className="mt-5 rounded-3xl bg-night p-6 text-white shadow-lift">
                      <p className="text-xs font-semibold text-on-dark-muted">Основание за плащане</p>
                      <p className="num mt-2 break-words text-2xl font-bold text-lime">{reference}</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <CopyButton text={reference} label="Копирай основанието" className="bg-night-2 text-white hover:bg-night-3" />
                      </div>
                      <p className="mt-4 text-xs text-on-dark-muted">Формат: {ACADEMY.bank.referenceTemplate}</p>
                    </div>
                  </div>
                  <div>
                    <dl className="divide-y divide-line rounded-3xl bg-paper ring-1 ring-ink/8">
                      {[
                        ["Получател", ACADEMY.bank.holder],
                        ["IBAN", ACADEMY.bank.iban],
                        ["BIC", ACADEMY.bank.bic],
                        ["Банка", ACADEMY.bank.bankName],
                        ["Сума", formatMoney(amount)],
                      ].map(([k, v]) => (
                        <div key={k} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                          <dt className="text-sm text-ink-3">{k}</dt>
                          <dd className="flex items-center gap-2">
                            <span className="num font-semibold text-ink">{v}</span>
                            {(k === "IBAN" || k === "BIC") && <CopyButton text={(v ?? "").replace(/\s/g, "")} label="" className="px-2" />}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <div className="mt-4">
                      <CopyButton text={bankDetailsText(reference, formatMoney(amount))} label="Копирай всички реквизити" />
                    </div>
                    <label className="mt-6 flex items-start gap-3 rounded-2xl bg-lime-soft p-4 text-[15px] text-ink ring-1 ring-lime/40">
                      <input
                        type="checkbox"
                        checked={paid}
                        onChange={(e) => {
                          setPaid(e.target.checked);
                          setErrors({});
                        }}
                        className="mt-0.5 size-5 accent-violet"
                      />
                      Наредих превода и ще прикача платежното нареждане в следващата стъпка.
                    </label>
                  </div>
                </div>
              ) : (
                <div className="grid gap-8 lg:grid-cols-[1.1fr_.9fr]">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="violet">Stripe Checkout</Badge>
                      {IS_PREVIEW && <Badge tone="amber">демо/mock плащане</Badge>}
                    </div>
                    <p className="text-[17px] leading-relaxed text-ink">
                      След като прикачите документите, ще ви пренасочим към защитената страница на платежния оператор, където въвеждате
                      данните на картата.
                    </p>
                    <ul className="space-y-2 text-[15px] text-ink-3">
                      {[
                        "Номерът на картата, срокът и CVV не се въвеждат и не се съхраняват на този сайт.",
                        "Сумата се изчислява на сървъра по кода на курса — не може да бъде променена от браузъра.",
                        "Мястото ви се резервира със статус „Очаква плащане“ до потвърждението от оператора.",
                      ].map((t) => (
                        <li key={t} className="flex gap-2">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="mt-0.5 shrink-0 text-ok" aria-hidden>
                            <path d="M5 12l5 5L20 7" />
                          </svg>
                          {t}
                        </li>
                      ))}
                    </ul>
                    {IS_PREVIEW && (
                      <p className="rounded-2xl bg-soon-soft p-4 text-sm font-semibold text-soon-ink">
                        Това е статичен преглед без сървър: плащането ще бъде симулирано и няма да има реално таксуване.
                      </p>
                    )}
                  </div>
                  <div className="rounded-3xl bg-paper p-6 ring-1 ring-ink/8">
                    <p className="text-sm text-ink-3">За плащане</p>
                    <p className="num text-4xl font-bold text-ink">{formatMoney(amount)}</p>
                    <p className="mt-1 text-sm text-ink-3">{item ? `${item.code} · ${item.title}` : ""}</p>
                    <div className="mt-5 flex items-center gap-3 rounded-2xl bg-card p-4 ring-1 ring-ink/8">
                      <svg width="34" height="24" viewBox="0 0 34 24" aria-hidden>
                        <rect width="34" height="24" rx="4" fill="#5354a3" />
                        <rect y="6" width="34" height="4" fill="#20223f" />
                        <rect x="4" y="15" width="12" height="3" rx="1.5" fill="#e4e2fa" />
                      </svg>
                      <p className="text-sm text-ink">Visa, Mastercard и др. — на страницата на оператора</p>
                    </div>
                  </div>
                </div>
              )}
              {errors.pay && (
                <p role="alert" className="mt-4 text-sm font-semibold text-danger">
                  {errors.pay}
                </p>
              )}
            </motion.div>
          ) : (
            <motion.div key="s3" {...anim} className="p-6 sm:p-10">
              <h2 className="text-xl font-bold">Прикачете документите</h2>
              <p className="mt-1 text-ink-3">PDF, JPG или PNG до {ACADEMY.upload.maxMb} MB. Можете да плъзнете файла върху картата.</p>
              <div className={cn("mt-6 grid gap-4", docs.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2")}>
                {docs.map((d) => (
                  <DropSlot
                    key={d.kind}
                    label={d.label}
                    hint={d.hint}
                    file={files[d.kind]}
                    error={fileErr[d.kind]}
                    progress={progress[d.kind]}
                    template={d.template}
                    onPick={(f) => pickFile(d.kind, f)}
                    onClear={() => setFiles((x) => ({ ...x, [d.kind]: undefined }))}
                    disabled={!!busy}
                  />
                ))}
              </div>
              <label className="mt-6 flex items-start gap-3 text-[15px] text-ink">
                <input
                  type="checkbox"
                  checked={gdpr}
                  onChange={(e) => {
                    setGdpr(e.target.checked);
                    setErrors((x) => ({ ...x, gdpr: undefined }));
                  }}
                  className="mt-0.5 size-5 accent-violet"
                />
                <span>
                  Запознат/а съм и давам съгласие {ACADEMY.company} да обработва личните данни на ученика и родителя за целите на
                  обучението, съгласно Регламент (ЕС) 2016/679 (GDPR).
                </span>
              </label>
              {(errors.docs || errors.gdpr) && (
                <p role="alert" className="mt-3 text-sm font-semibold text-danger">
                  {errors.docs} {errors.gdpr}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {!done && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-paper px-6 py-4 sm:px-10">
            <Button variant="ghost" onClick={() => setStep((s) => Math.max(1, s - 1))} disabled={step === 1 || !!busy}>
              ← Назад
            </Button>
            <p className="num text-sm text-ink-3">Стъпка {step} от 3</p>
            {step < 3 ? (
              <Button onClick={next}>Продължи →</Button>
            ) : (
              <Button onClick={submit} disabled={!!busy}>
                {busy === "upload" ? "Качване…" : busy === "checkout" ? "Към плащането…" : method === "card" ? "Подай и плати с карта" : "Подай заявката"}
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Демо плащане с карта — без полета за карта; само симулира отговора на оператора. */}
      <Modal open={!!mockPay} onClose={() => setMockPay(null)} title="Демо плащане с карта">
        {mockPay && (
          <div className="space-y-4">
            <Badge tone="amber">демо/mock плащане</Badge>
            <p className="text-ink">
              {mockPay.reason === "preview"
                ? "В статичния преглед няма сървър за плащания."
                : "Сървърът за картови плащания не е конфигуриран (липсва STRIPE_SECRET_KEY)."}{" "}
              В реалния поток тук браузърът се пренасочва към Stripe Checkout, където се въвеждат данните на картата.
            </p>
            <p className="num rounded-2xl bg-paper p-4 text-lg font-bold text-ink ring-1 ring-ink/8">
              {mockPay.id} · {formatMoney(mockPay.amount)}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => {
                  dispatch({ type: "payment", id: mockPay.id, status: "платено", mock: true });
                  setMockPay(null);
                }}
              >
                Симулирай успешно плащане
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  dispatch({ type: "payment", id: mockPay.id, status: "очаква", mock: true });
                  setMockPay(null);
                }}
              >
                Плати по-късно
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </Section>
  );
}

function DropSlot({
  label,
  hint,
  file,
  error,
  progress,
  template,
  onPick,
  onClear,
  disabled,
}: {
  label: string;
  hint: string;
  file?: File;
  error?: string;
  progress?: number;
  template?: { label: string; href: string };
  onPick: (f: File | undefined) => void;
  onClear: () => void;
  disabled?: boolean;
}) {
  const [over, setOver] = useState(false);
  const id = `up-${label.replace(/\s/g, "")}`;
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onPick(e.dataTransfer.files[0]);
      }}
      className={cn(
        "relative flex min-h-48 flex-col rounded-3xl border-2 border-dashed p-5 transition-colors",
        over ? "border-violet bg-lilac" : file ? "border-ok/50 bg-mint-soft" : error ? "border-danger/60 bg-overdue-soft" : "border-ink/20 bg-paper",
      )}
    >
      <p className="font-bold text-ink">{label}</p>
      <p className="text-sm text-ink-3">{hint}</p>
      {template && <TemplateLink template={template} />}
      <div className="mt-auto pt-4">
        {file ? (
          <div className="rounded-2xl bg-card p-3 shadow-soft ring-1 ring-ink/8">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-semibold text-ink" title={file.name}>
                {file.name}
              </p>
              {!disabled && progress == null && (
                <button onClick={onClear} className="shrink-0 rounded-full px-2 py-1 text-xs font-semibold text-danger hover:bg-overdue-soft" aria-label={`Премахни ${file.name}`}>
                  Премахни
                </button>
              )}
            </div>
            <p className="num text-xs text-ink-3">{formatBytes(file.size)}</p>
            {progress != null && (
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-lilac" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={`Качване на ${label}`}>
                <div className="h-full rounded-full bg-violet transition-[width]" style={{ width: `${progress}%` }} />
              </div>
            )}
          </div>
        ) : (
          <label htmlFor={id} className="flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-card text-sm font-semibold text-violet-deep shadow-soft ring-1 ring-violet/25 hover:ring-violet/50">
            Избери файл
          </label>
        )}
        <input id={id} type="file" accept={ACADEMY.upload.accept} className="sr-only" disabled={disabled} onChange={(e) => onPick(e.target.files?.[0])} />
        {error && <p className="mt-2 text-sm font-semibold text-danger">{error}</p>}
      </div>
    </div>
  );
}

/** Връзка към образец — показва се само ако файлът реално съществува; иначе ясен заместващ текст. */
function TemplateLink({ template }: { template: { label: string; href: string } }) {
  const url = asset(template.href);
  const state = useAssetAvailable(url);
  if (state === "ok") {
    return (
      <a href={url} download className="mt-1 text-sm font-semibold text-violet-deep underline">
        Изтегли образец (PDF)
      </a>
    );
  }
  if (state === "checking") return <p className="mt-1 text-xs text-ink-3">Проверка за образец…</p>;
  return (
    <p className="mt-1 text-xs text-ink-3">
      {IS_PREVIEW ? "В прегледа образецът не е наличен." : "Образецът временно не е наличен."} Поискайте „{template.label}“ на{" "}
      <span className="font-semibold text-ink">{ACADEMY.email}</span>.
    </p>
  );
}
