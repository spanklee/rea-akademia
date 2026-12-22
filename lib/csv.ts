import { ACADEMY } from "@/data/academy";
import { PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/payments";
import type { EnrollmentRequest } from "@/types";

// Експорт на заявките за записване в CSV.
// Разделител „;“ и BOM — така Excel с български регионални настройки отваря файла
// с правилна кирилица и колони.

const SEP = ";";

function cell(v: unknown): string {
  const s = v == null ? "" : String(v);
  // Защита от CSV/формула инжекция при отваряне в Excel.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

const COLUMNS: [string, (e: EnrollmentRequest) => unknown][] = [
  ["Номер", (e) => e.id],
  ["Дата", (e) => e.createdAt.slice(0, 16).replace("T", " ")],
  ["Код", (e) => e.courseCode],
  ["Курс", (e) => e.courseTitle],
  ["Ученик", (e) => e.studentName],
  ["Клас", (e) => e.studentGrade],
  ["Родител", (e) => e.parentName],
  ["Имейл", (e) => e.email],
  ["Телефон", (e) => e.phone],
  [`Сума (${ACADEMY.currency.code})`, (e) => (e.amount == null ? "" : e.amount.toFixed(2).replace(".", ","))],
  ["Метод на плащане", (e) => PAYMENT_METHOD_LABEL[e.paymentMethod]],
  ["Статус на плащане", (e) => PAYMENT_STATUS_LABEL[e.paymentStatus] + (e.paymentMock ? " (демо)" : "")],
  ["Основание", (e) => e.paymentReference],
  ["Документи", (e) => e.docs.map((d) => `${d.kind}: ${d.status}`).join(", ")],
  ["Статус на заявката", (e) => e.status],
];

export function enrollmentsToCsv(list: EnrollmentRequest[]): string {
  const rows = [COLUMNS.map(([h]) => cell(h)).join(SEP), ...list.map((e) => COLUMNS.map(([, f]) => cell(f(e))).join(SEP))];
  return rows.join("\r\n");
}

/** Изтегля CSV файл. Връща false, ако средата блокира изтеглянията (напр. вграден преглед). */
export function downloadCsv(csv: string, fileName: string): boolean {
  try {
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}
