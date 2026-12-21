import { IS_PREVIEW } from "@/lib/paths";
import type { PaymentStatus } from "@/types";

// Картови плащания — клиентската част.
//
// Сигурност: сайтът НЕ събира номер на карта, CVV или срок. Клиентът изпраща към
// /api/checkout само номер на заявката, код на курса и брой изпити; сумата се изчислява
// на сървъра от каталога, а данните на картата се въвеждат в хостнатата страница на Stripe.
//
// Режими:
//  - статичен преглед (NEXT_PUBLIC_PREVIEW=1) → само демо симулация;
//  - сървър без STRIPE_SECRET_KEY → /api/checkout връща 501 и клиентът минава в демо режим;
//  - сървър със STRIPE_SECRET_KEY → реален Stripe Checkout (пренасочване).

export interface CheckoutInput {
  requestId: string;
  code: string;
  pack?: number;
  email: string;
  studentName: string;
}

export type CheckoutStart =
  | { kind: "redirect"; url: string; sessionId: string }
  | { kind: "mock"; reason: "preview" | "unconfigured" };

export async function startCardCheckout(input: CheckoutInput): Promise<CheckoutStart> {
  if (IS_PREVIEW) return { kind: "mock", reason: "preview" };
  const res = await fetch("/api/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (res.status === 501 || res.status === 404) return { kind: "mock", reason: "unconfigured" };
  const data = (await res.json().catch(() => ({}))) as { url?: string; id?: string; error?: string };
  if (!res.ok || !data.url || !data.id) throw new Error(data.error ?? "Неуспешно иницииране на плащането.");
  return { kind: "redirect", url: data.url, sessionId: data.id };
}

/** Проверява статуса на Checkout сесия след връщане от Stripe. */
export async function verifyCheckout(sessionId: string): Promise<PaymentStatus> {
  if (IS_PREVIEW) return "в_проверка";
  try {
    const res = await fetch(`/api/checkout?session_id=${encodeURIComponent(sessionId)}`);
    if (!res.ok) return "в_проверка";
    const data = (await res.json()) as { paymentStatus?: PaymentStatus };
    return data.paymentStatus ?? "в_проверка";
  } catch {
    return "в_проверка";
  }
}

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  очаква: "Очаква плащане",
  платено: "Платено",
  в_проверка: "В проверка",
};

export const PAYMENT_METHOD_LABEL = { bank: "Банков превод", card: "Карта" } as const;
