"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { Modal } from "@/components/ui/Modal";
import { TabPills } from "@/components/ui/TabPills";
import { AuditLog } from "./AuditLog";
import { ACADEMY } from "@/data/academy";
import { COURSES } from "@/data/courses";
import { FUTURE_SUBJECTS } from "@/data/content";
import { ROLE_LABEL } from "@/lib/auth";
import { downloadCsv, enrollmentsToCsv } from "@/lib/csv";
import { cn, formatBytes, formatDateTime, formatMoney, todayLocal } from "@/lib/format";
import { bankDetailsText } from "@/lib/reference";
import { PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/payments";
import { STORAGE_MODE } from "@/lib/storage";
import { useStore } from "@/lib/store";
import type { DocStatus, EnrollmentRequest, EnrollmentStatus, PaymentStatus, PortalUser } from "@/types";
import { PortalCard } from "./PortalCard";

const STATUS_TONE: Record<EnrollmentStatus, "violet" | "amber" | "ok" | "danger"> = {
  нова: "violet",
  "в проверка": "amber",
  одобрена: "ok",
  отказана: "danger",
};
const PAY_TONE: Record<PaymentStatus, "amber" | "ok" | "violet"> = { очаква: "amber", платено: "ok", в_проверка: "violet" };
const DOC_TONE: Record<DocStatus, "gray" | "violet" | "ok" | "danger"> = { липсва: "gray", получен: "violet", одобрен: "ok", отказан: "danger" };
type Tab = "заявки" | "акаунти" | "списъци" | "отзиви" | "одит";

function subjectName(id: string) {
  if (id.startsWith("konsultacia:")) return `Консултация · ${id.split(":")[1]}`;
  if (id === "ai-asistent") return "Асистент „Рея“ (AI)";
  if (id.startsWith("course:")) return COURSES.find((c) => `course:${c.id}` === id)?.title ?? id;
  return FUTURE_SUBJECTS.find((s) => s.id === id)?.title ?? id;
}

export function AdminView() {
  const { state, dispatch } = useStore();
  const [tab, setTab] = useState<Tab>("заявки");
  const [filter, setFilter] = useState<EnrollmentStatus | "всички">("всички");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const list = useMemo(
    () =>
      state.enrollments.filter(
        (e) =>
          (filter === "всички" || e.status === filter) &&
          (!q || `${e.id} ${e.studentName} ${e.parentName} ${e.courseCode} ${e.email}`.toLowerCase().includes(q.toLowerCase())),
      ),
    [state.enrollments, filter, q],
  );
  const open = state.enrollments.find((e) => e.id === openId) ?? null;
  const pendingReviews = state.reviews.filter((r) => r.status === "чака").length;
  const pendingAccounts = state.accounts.filter((u) => u.status === "чака одобрение").length;
  const csv = useMemo(() => enrollmentsToCsv(list), [list]);
  const [csvNote, setCsvNote] = useState<string | null>(null);

  const kpis = [
    { l: "Нови заявки", v: state.enrollments.filter((e) => e.status === "нова").length },
    { l: "В проверка", v: state.enrollments.filter((e) => e.status === "в проверка").length },
    { l: "Документи за преглед", v: state.enrollments.flatMap((e) => e.docs).filter((d) => d.status === "получен").length },
    { l: "Очакващи плащане", v: state.enrollments.filter((e) => e.paymentStatus !== "платено").length },
    { l: "Отзиви за модерация", v: pendingReviews },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-muted">Администрация</p>
          <h1 className="text-[clamp(1.8rem,3vw,2.4rem)] font-bold leading-tight">Заявки и документи</h1>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={STORAGE_MODE === "supabase" ? "ok" : "gray"}>Storage: {STORAGE_MODE === "supabase" ? "Supabase" : "mock"}</Badge>
          <Button variant="ghost" size="sm" onClick={() => setConfirmReset(true)}>
            Нулирай демо данните
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {kpis.map((k, i) => (
          <div key={k.l} className={cn("rounded-3xl p-5 shadow-soft", i === 0 ? "bg-violet text-on-violet" : "bg-card ring-1 ring-ink/5")}>
            <p className={cn("text-sm font-semibold", i === 0 ? "text-on-violet-muted" : "text-muted")}>{k.l}</p>
            <p className="num mt-1 text-4xl font-bold">{k.v}</p>
          </div>
        ))}
      </div>

      <TabPills
        label="Раздели"
        value={tab}
        onChange={setTab}
        items={(["заявки", "акаунти", "списъци", "отзиви", "одит"] as Tab[]).map((t) => ({
          id: t,
          label: (
            <>
              <span className="capitalize">{t}</span>
              {t === "отзиви" && pendingReviews > 0 && <span className="num ml-1.5 rounded-full bg-violet px-1.5 text-xs text-on-violet">{pendingReviews}</span>}
              {t === "акаунти" && pendingAccounts > 0 && <span className="num ml-1.5 rounded-full bg-violet px-1.5 text-xs text-on-violet">{pendingAccounts}</span>}
            </>
          ),
        }))}
      />

      {tab === "заявки" && (
        <PortalCard
          title={`Заявки за записване (${list.length})`}
          action={
            <div className="flex flex-wrap gap-2">
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Търси име, код, номер…" aria-label="Търсене в заявките" className="min-h-10 rounded-full bg-paper px-4 text-sm ring-1 ring-ink/10 focus:outline-none focus:ring-2 focus:ring-violet" />
              <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} aria-label="Филтър по статус" className="min-h-10 rounded-full bg-paper px-3 text-sm font-semibold ring-1 ring-ink/10">
                {["всички", "нова", "в проверка", "одобрена", "отказана"].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <Button
                size="sm"
                variant="secondary"
                disabled={list.length === 0}
                onClick={() => {
                  const ok = downloadCsv(csv, `rea-zayavki-${todayLocal()}.csv`);
                  setCsvNote(ok ? `Изтеглен файл с ${list.length} заявки. Ако не се появи, използвайте „Копирай CSV“.` : "Изтеглянето е блокирано тук — използвайте „Копирай CSV“.");
                }}
              >
                Експорт CSV
              </Button>
              {list.length > 0 && <CopyButton text={csv} label="Копирай CSV" />}
            </div>
          }
        >
          {csvNote && (
            <p role="status" className="mb-4 rounded-xl bg-paper px-4 py-2 text-sm text-ink ring-1 ring-ink/8">
              {csvNote}
            </p>
          )}
          {state.enrollments.length === 0 ? (
            <div className="rounded-2xl bg-paper p-8 text-center">
              <p className="font-semibold">Все още няма заявки.</p>
              <p className="mt-1 text-sm text-muted">Подайте заявка от секция „Записване“ на сайта — тя ще се появи тук веднага, дори в друг таб.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-left text-sm">
                <thead className="text-muted">
                  <tr>
                    <th className="pb-2 font-semibold">Номер</th>
                    <th className="pb-2 font-semibold">Ученик</th>
                    <th className="pb-2 font-semibold">Курс</th>
                    <th className="pb-2 font-semibold">Сума</th>
                    <th className="pb-2 font-semibold">Плащане</th>
                    <th className="pb-2 font-semibold">Документи</th>
                    <th className="pb-2 font-semibold">Статус</th>
                    <th className="pb-2" />
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence initial={false}>
                    {list.map((e) => (
                      <motion.tr key={e.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-t border-line">
                        <td className="num py-3 font-semibold text-violet">{e.id}</td>
                        <td className="py-3">
                          <p className="font-semibold">{e.studentName}</p>
                          <p className="text-xs text-muted">{formatDateTime(e.createdAt)}</p>
                        </td>
                        <td className="num py-3">{e.courseCode}</td>
                        <td className="num py-3">{formatMoney(e.amount)}</td>
                        <td className="py-3">
                          <div className="flex flex-col items-start gap-1">
                            <span className="text-xs font-semibold text-ink-3">{PAYMENT_METHOD_LABEL[e.paymentMethod]}</span>
                            <Badge tone={PAY_TONE[e.paymentStatus]}>{PAYMENT_STATUS_LABEL[e.paymentStatus]}</Badge>
                          </div>
                        </td>
                        <td className="py-3">
                          <div className="flex gap-1">
                            {e.docs.map((d) => (
                              <span key={d.kind} title={`${d.kind}: ${d.status}`} className={cn("size-3 rounded-full", d.status === "одобрен" ? "bg-ok" : d.status === "отказан" ? "bg-danger" : d.status === "получен" ? "bg-violet" : "bg-ink/15")} />
                            ))}
                          </div>
                        </td>
                        <td className="py-3">
                          <Badge tone={STATUS_TONE[e.status]}>{e.status}</Badge>
                        </td>
                        <td className="py-3 text-right">
                          <Button size="sm" variant="secondary" onClick={() => setOpenId(e.id)}>
                            Преглед
                          </Button>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          )}
        </PortalCard>
      )}

      {tab === "одит" && <AuditLog />}

      {tab === "списъци" && (
        <PortalCard title={`Консултации и „Уведоми ме“ (${state.waitlist.length})`}>
          {state.waitlist.length === 0 ? (
            <p className="text-muted">Няма записани. Опитайте „Уведоми ме при старт“ или „Безплатна консултация“ на сайта.</p>
          ) : (
            <ul className="divide-y divide-line">
              {state.waitlist.map((w) => (
                <li key={w.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-semibold">{w.name}</p>
                    <p className="text-sm text-muted">
                      {w.email}
                      {w.grade ? ` · ${w.grade} клас` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge tone={w.subjectId.startsWith("konsultacia") ? "lime" : "violet"}>{subjectName(w.subjectId)}</Badge>
                    <p className="mt-1 text-xs text-muted">{formatDateTime(w.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </PortalCard>
      )}

      {tab === "акаунти" && <AccountsPanel />}

      {tab === "отзиви" && (
        <PortalCard title="Модерация на отзиви">
          {state.reviews.length === 0 ? (
            <p className="text-muted">Няма отзиви.</p>
          ) : (
            <ul className="space-y-3">
              {state.reviews.map((r) => (
                <li key={r.id} className="rounded-2xl bg-paper p-4 ring-1 ring-ink/5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">
                      {r.author} · {r.relation} {r.isTest && <Badge tone="amber">тестов</Badge>}
                    </p>
                    <Badge tone={r.status === "публикуван" ? "ok" : r.status === "отхвърлен" ? "danger" : "violet"}>{r.status}</Badge>
                  </div>
                  <p className="mt-2">{r.text}</p>
                  <p className="num mt-1 text-xs text-muted">
                    {r.rating}/5 · {r.course || "без курс"} · {formatDateTime(r.createdAt)}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" onClick={() => dispatch({ type: "reviewStatus", id: r.id, status: "публикуван" })} disabled={r.status === "публикуван"}>
                      Публикувай
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => dispatch({ type: "reviewStatus", id: r.id, status: "отхвърлен" })} disabled={r.status === "отхвърлен"}>
                      Отхвърли
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </PortalCard>
      )}

      <Modal open={!!open} onClose={() => setOpenId(null)} title={open ? `Заявка ${open.id}` : ""} wide>
        {open && <RequestDetail r={open} />}
      </Modal>

      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title="Нулиране на демо данните">
        <p className="text-muted">Ще бъдат изтрити всички заявки, списъци, отзиви и промени в дневника, направени в този браузър. Действието е необратимо.</p>
        <div className="mt-5 flex gap-2">
          <Button
            variant="danger"
            onClick={() => {
              dispatch({ type: "reset" });
              setConfirmReset(false);
            }}
          >
            Нулирай
          </Button>
          <Button variant="ghost" onClick={() => setConfirmReset(false)}>
            Отказ
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function RequestDetail({ r }: { r: EnrollmentRequest }) {
  const { dispatch } = useStore();
  const allApproved = r.docs.every((d) => d.status === "одобрен");
  const paidOk = r.paymentStatus === "платено";
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          ["Ученик", `${r.studentName}, ${r.studentGrade} клас`],
          ["Родител", r.parentName],
          ["Контакт", `${r.email} · ${r.phone}`],
          ["Курс", `${r.courseCode} — ${r.courseTitle}`],
          ["Сума", formatMoney(r.amount)],
          ["Основание", r.paymentReference],
        ].map(([k, v]) => (
          <div key={k}>
            <p className="text-sm text-muted">{k}</p>
            <p className="num break-words font-semibold">{v}</p>
          </div>
        ))}
      </div>
      <div className="rounded-2xl bg-paper p-4 ring-1 ring-ink/8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-bold">Плащане</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <Badge tone="gray">{PAYMENT_METHOD_LABEL[r.paymentMethod]}</Badge>
              <Badge tone={PAY_TONE[r.paymentStatus]}>{PAYMENT_STATUS_LABEL[r.paymentStatus]}</Badge>
              {r.paymentMock && <Badge tone="amber">демо/mock плащане</Badge>}
            </div>
            {r.checkoutSessionId && <p className="num mt-1 truncate text-xs text-ink-3">Stripe сесия: {r.checkoutSessionId}</p>}
            {r.paymentMethod === "bank" && <p className="mt-1 text-xs text-ink-3">Сверете превода по основание „{r.paymentReference}“.</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <CopyButton text={ACADEMY.bank.iban.replace(/\s/g, "")} label="Копирай IBAN" />
              <CopyButton text={r.paymentReference} label="Копирай основание" />
              <CopyButton text={bankDetailsText(r.paymentReference, formatMoney(r.amount))} label="Всички реквизити" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {(["в_проверка", "платено", "очаква"] as PaymentStatus[]).map((st) => (
              <Button key={st} size="sm" variant={st === "платено" ? "primary" : "secondary"} disabled={r.paymentStatus === st} onClick={() => dispatch({ type: "payment", id: r.id, status: st })}>
                {PAYMENT_STATUS_LABEL[st]}
              </Button>
            ))}
          </div>
        </div>
      </div>
      <div>
        <p className="mb-2 font-bold">Документи</p>
        <ul className="space-y-2">
          {r.docs.map((d) => (
            <li key={d.kind} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-card p-3 ring-1 ring-ink/5">
              <div className="min-w-0">
                <p className="font-semibold capitalize">{d.kind}</p>
                <p className="truncate text-xs text-muted" title={d.storagePath}>
                  {d.fileName} · {formatBytes(d.size)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={DOC_TONE[d.status]}>{d.status}</Badge>
                <Button size="sm" variant="secondary" onClick={() => dispatch({ type: "docStatus", id: r.id, kind: d.kind, status: "одобрен" })}>
                  Одобри
                </Button>
                <Button size="sm" variant="danger" onClick={() => dispatch({ type: "docStatus", id: r.id, kind: d.kind, status: "отказан" })}>
                  Откажи
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-5">
        <span className="mr-2 text-sm text-muted">Статус:</span>
        <Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge>
        <span className="flex-1" />
        <Button size="sm" variant="secondary" onClick={() => dispatch({ type: "enrollmentStatus", id: r.id, status: "в проверка" })}>
          В проверка
        </Button>
        <Button size="sm" onClick={() => dispatch({ type: "enrollmentStatus", id: r.id, status: "одобрена" })} disabled={!allApproved || !paidOk} title={allApproved && paidOk ? "" : "Първо одобрете документите и потвърдете плащането"}>
          Одобри заявката
        </Button>
        <Button size="sm" variant="danger" onClick={() => dispatch({ type: "enrollmentStatus", id: r.id, status: "отказана" })}>
          Откажи
        </Button>
      </div>
      {(!allApproved || !paidOk) && <p className="text-sm text-ink-3">Заявката може да бъде одобрена, след като документите са одобрени и плащането е потвърдено.</p>}
    </div>
  );
}

/** Регистрирани акаунти: одобрение на учители и зачисляване на групи. */
function AccountsPanel() {
  const { state, dispatch } = useStore();
  const accounts = [...state.accounts].sort((a, b) => (a.status === "чака одобрение" ? -1 : 0) - (b.status === "чака одобрение" ? -1 : 0));
  return (
    <PortalCard title={`Регистрирани акаунти (${accounts.length})`}>
      {accounts.length === 0 ? (
        <p className="text-ink-3">Няма регистрации. Опитайте „Регистрация“ на екрана за вход в „Дневник“.</p>
      ) : (
        <ul className="space-y-3">
          {accounts.map((u) => (
            <AccountRow key={u.id} u={u} groups={state.portal.groups} onStatus={(status, groupIds) => dispatch({ type: "accountStatus", id: u.id, status, groupIds })} />
          ))}
        </ul>
      )}
    </PortalCard>
  );
}

function AccountRow({
  u,
  groups,
  onStatus,
}: {
  u: PortalUser;
  groups: { id: string; name: string; courseCode: string; subject: string }[];
  onStatus: (s: "активен" | "отказан", groupIds?: string[]) => void;
}) {
  const [sel, setSel] = useState<string[]>(() => u.groupIds?.length ? u.groupIds : groups.filter((g) => g.subject === u.subject).slice(0, 1).map((g) => g.id));
  const pending = u.status === "чака одобрение";
  return (
    <li className="rounded-2xl bg-paper p-4 ring-1 ring-ink/8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-ink">{u.name}</p>
          <p className="text-sm text-ink-3">
            {u.email} · {ROLE_LABEL[u.role]}
            {u.subject ? ` · ${u.subject}` : ""}
            {u.createdAt ? ` · ${formatDateTime(u.createdAt)}` : ""}
          </p>
        </div>
        <Badge tone={pending ? "amber" : u.status === "отказан" ? "danger" : "ok"}>{u.status ?? "активен"}</Badge>
      </div>
      {u.role === "teacher" && u.status !== "отказан" && (
        <fieldset className="mt-3">
          <legend className="mb-1.5 text-sm font-semibold text-ink">Групи</legend>
          <div className="flex flex-wrap gap-2">
            {groups.map((g) => (
              <label key={g.id} className={cn("flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-sm ring-1", sel.includes(g.id) ? "bg-lavender-soft text-violet-deep ring-violet/30" : "bg-card text-ink ring-ink/10")}>
                <input
                  type="checkbox"
                  className="size-4 accent-violet"
                  checked={sel.includes(g.id)}
                  onChange={(e) => setSel((x) => (e.target.checked ? [...x, g.id] : x.filter((id) => id !== g.id)))}
                />
                {g.name} <span className="num text-xs text-ink-3">{g.courseCode}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {u.role === "teacher" && u.status !== "отказан" && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => onStatus("активен", sel)}>
            {pending ? "Одобри и зачисли групите" : "Запази групите"}
          </Button>
          {pending && (
            <Button size="sm" variant="danger" onClick={() => onStatus("отказан")}>
              Откажи
            </Button>
          )}
        </div>
      )}
    </li>
  );
}
