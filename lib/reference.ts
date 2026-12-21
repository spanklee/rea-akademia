import { ACADEMY } from "@/data/academy";

/**
 * Генерира основание за банков превод във формата, който академията изисква:
 * „КОД НА КУРСА/ИМЕ И ФАМИЛИЯ НА УЧЕНИКА“, напр. „01-07/Петър Петров“.
 * Банките в България приемат до 140 знака в основанието.
 */
export function paymentReference(code: string, studentName: string): string {
  const name = studentName.trim().replace(/\s+/g, " ");
  const ref = `${code.trim()}/${name}`;
  return ref.slice(0, 140);
}

/** Кратък номер на заявка за проследяване (напр. „РЕЯ-7K3Q9“). */
export function requestNumber(): string {
  const alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
  let s = "";
  for (let i = 0; i < 5; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `РЕЯ-${s}`;
}

export function bankDetailsText(reference: string, amount: string): string {
  const b = ACADEMY.bank;
  return [
    `Получател: ${b.holder}`,
    `IBAN: ${b.iban}`,
    `BIC: ${b.bic}`,
    `Банка: ${b.bankName}`,
    `Сума: ${amount}`,
    `Основание: ${reference}`,
  ].join("\n");
}
