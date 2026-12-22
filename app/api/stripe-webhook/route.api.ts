import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

// POST /api/stripe-webhook — минимален webhook за сървърна верификация на картовите плащания.
// Договорът е описан в docs/stripe-webhook.md.
//
// 1. Проверява подписа `Stripe-Signature` (HMAC-SHA256 със STRIPE_WEBHOOK_SECRET, допуск 5 мин.).
// 2. Приема само събитията за Checkout сесии и ги превежда към PaymentStatus на заявката.
// 3. Записва резултата чрез recordPayment() — тук се включва базата данни (напр. Supabase).
//
// Файлът е .api.ts и се включва само при сървърен build (виж next.config.ts).

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TOLERANCE_SEC = 300;

type PaymentStatus = "очаква" | "платено" | "в_проверка";

interface CheckoutSession {
  id: string;
  client_reference_id?: string | null;
  payment_status?: "paid" | "unpaid" | "no_payment_required";
  amount_total?: number | null;
  currency?: string | null;
  metadata?: Record<string, string>;
}

interface StripeEvent {
  id: string;
  type: string;
  data: { object: CheckoutSession };
}

function verifySignature(payload: string, header: string | null, secret: string): boolean {
  if (!header) return false;
  const parts = Object.fromEntries(
    header.split(",").map((kv) => {
      const i = kv.indexOf("=");
      return [kv.slice(0, i).trim(), kv.slice(i + 1).trim()];
    }),
  ) as Record<string, string>;
  const t = Number(parts.t);
  const v1 = header
    .split(",")
    .filter((kv) => kv.trim().startsWith("v1="))
    .map((kv) => kv.trim().slice(3));
  if (!t || !v1.length || Math.abs(Date.now() / 1000 - t) > TOLERANCE_SEC) return false;
  const expected = createHmac("sha256", secret).update(`${t}.${payload}`, "utf8").digest("hex");
  const exp = Buffer.from(expected, "hex");
  return v1.some((sig) => {
    const got = Buffer.from(sig, "hex");
    return got.length === exp.length && timingSafeEqual(got, exp);
  });
}

/** Превежда събитие от Stripe към статус на плащането по заявката. */
function toStatus(type: string, session: CheckoutSession): PaymentStatus | null {
  switch (type) {
    case "checkout.session.completed":
      // При банкови методи с отложено плащане сесията е „completed“, но още „unpaid“.
      return session.payment_status === "paid" ? "платено" : "в_проверка";
    case "checkout.session.async_payment_succeeded":
      return "платено";
    case "checkout.session.async_payment_failed":
    case "checkout.session.expired":
      return "очаква";
    default:
      return null;
  }
}

/**
 * Записва статуса на плащането. ТУК се свързва базата данни.
 * Трябва да е идемпотентно: Stripe може да изпрати едно и също събитие повече от веднъж.
 */
async function recordPayment(update: {
  eventId: string;
  requestId: string;
  sessionId: string;
  status: PaymentStatus;
  amountMinor: number | null;
  currency: string | null;
}): Promise<void> {
  console.info("[stripe-webhook] плащане", update);
}

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook не е конфигуриран." }, { status: 501 });

  const payload = await req.text();
  if (!verifySignature(payload, req.headers.get("stripe-signature"), secret)) {
    return NextResponse.json({ error: "Невалиден подпис." }, { status: 400 });
  }

  let event: StripeEvent;
  try {
    event = JSON.parse(payload) as StripeEvent;
  } catch {
    return NextResponse.json({ error: "Невалидно тяло." }, { status: 400 });
  }

  const session = event.data?.object;
  const status = session ? toStatus(event.type, session) : null;
  // Непознати събития се потвърждават с 200, за да не ги изпраща Stripe отново.
  if (!status || !session) return NextResponse.json({ received: true, ignored: event.type });

  const requestId = session.client_reference_id ?? session.metadata?.requestId ?? "";
  if (!requestId) return NextResponse.json({ received: true, ignored: "липсва номер на заявка" });

  await recordPayment({
    eventId: event.id,
    requestId,
    sessionId: session.id,
    status,
    amountMinor: session.amount_total ?? null,
    currency: session.currency ?? null,
  });
  return NextResponse.json({ received: true, requestId, status });
}
