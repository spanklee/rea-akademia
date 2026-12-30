"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/NotebookArt";
import { matches, SearchField } from "@/components/ui/SearchField";
import { ROLE_LABEL } from "@/lib/auth";
import { downloadCsv } from "@/lib/csv";
import { formatDateTime } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { AuditEntry } from "@/types";
import { PortalCard } from "./PortalCard";

// Одит (демо): кой и кога е променил статус на задача, заявка, плащане, документ, профил или отзив.
// Записва се в localStorage на браузъра — не е доказателство за реален одит, а модел на интерфейса.

const KIND: Record<AuditEntry["kind"], { label: string; tone: "violet" | "amber" | "ok" | "gray" | "lime" | "mint" }> = {
  assignment: { label: "Задача", tone: "violet" },
  enrollment: { label: "Заявка", tone: "amber" },
  payment: { label: "Плащане", tone: "ok" },
  document: { label: "Документ", tone: "gray" },
  account: { label: "Профил", tone: "lime" },
  review: { label: "Отзив", tone: "mint" },
};

const csvCell = (v: string) => `"${v.replace(/"/g, '""')}"`;

export function AuditLog() {
  const { state } = useStore();
  const [kind, setKind] = useState<"всички" | AuditEntry["kind"]>("всички");
  const [q, setQ] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const rows = useMemo(() => state.audit.filter((e) => (kind === "всички" || e.kind === kind) && matches(q, e.actor, e.action, e.target)), [state.audit, kind, q]);

  return (
    <PortalCard
      title={`Одит на промените (${state.audit.length})`}
      action={
        <div className="flex flex-wrap items-center gap-2">
          <SearchField value={q} onChange={setQ} label="Търсене в одита" placeholder="Търси човек или обект…" className="w-56" />
          <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} aria-label="Тип промяна" className="min-h-10 rounded-full bg-card px-3 text-sm font-semibold ring-1 ring-ink/12">
            <option value="всички">Всички</option>
            {(Object.keys(KIND) as AuditEntry["kind"][]).map((k) => (
              <option key={k} value={k}>
                {KIND[k].label}
              </option>
            ))}
          </select>
          <Button
            size="sm"
            variant="secondary"
            disabled={!rows.length}
            onClick={() => {
              const csv = ["Време;Кой;Роля;Действие;Обект", ...rows.map((e) => [e.at, e.actor, e.role ? (e.role === "система" ? "система" : ROLE_LABEL[e.role]) : "", e.action, e.target].map(csvCell).join(";"))].join("\r\n");
              setNote(downloadCsv(csv, "rea-odit.csv") ? "Свален rea-odit.csv" : "Изтеглянето е блокирано в този преглед.");
            }}
          >
            CSV
          </Button>
        </div>
      }
    >
      <p className="mb-4 flex flex-wrap items-center gap-2 text-sm text-ink-3">
        <Badge tone="amber">Демо</Badge>
        Записите се пазят само в този браузър (до 200). В продукция одитът се пише от сървъра и не може да се редактира от клиента.
        {note && <span role="status" className="font-semibold text-ink">{note}</span>}
      </p>
      {rows.length === 0 ? (
        <EmptyState art="marginalia" title={state.audit.length ? "Няма записи по този филтър" : "Още няма промени"}>
          Сменете статус на заявка, предайте задача като ученик или прегледайте задача като учител — промяната ще се появи тук с време и автор.
        </EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-ink-3">
              <tr>
                <th scope="col" className="py-2 pr-4 font-semibold">Време</th>
                <th scope="col" className="py-2 pr-4 font-semibold">Кой</th>
                <th scope="col" className="py-2 pr-4 font-semibold">Действие</th>
                <th scope="col" className="py-2 font-semibold">Обект</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((e) => (
                <tr key={e.id} className="align-top">
                  <td className="num whitespace-nowrap py-2.5 pr-4 text-ink-3">{formatDateTime(e.at)}</td>
                  <td className="py-2.5 pr-4">
                    <span className="block font-semibold text-ink">{e.actor}</span>
                    <span className="text-xs text-ink-3">{e.role ? (e.role === "система" ? "сайт" : ROLE_LABEL[e.role]) : ""}</span>
                  </td>
                  <td className="py-2.5 pr-4">
                    <Badge tone={KIND[e.kind].tone}>{KIND[e.kind].label}</Badge> <span className="text-ink">{e.action}</span>
                  </td>
                  <td className="py-2.5 text-ink">{e.target}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PortalCard>
  );
}
