import { NextResponse } from "next/server";
import { ACADEMY } from "@/data/academy";
import { examPackagePrice, lookupCode } from "@/lib/catalog";
import { paymentReference } from "@/lib/reference";

// POST /api/checkout — създава Stripe Checkout сесия за картово плащане.
// GET  /api/checkout?session_id=… — проверява статуса на сесията след връщане.
//
// Файлът е с разширение .api.ts и се включва само при сървърен build
// (виж pageExtensions в next.config.ts); статичният експорт го пропуска.
//
// Сигурност:
//  - сумата се изчислява тук от каталога; клиентът не може да я промени;
//  - данни за карта не минават през този сървър — въвеждат се в страницата на Stripe;
//  - Idempotency-Key = номер на заявката (повторно натискане не създава второ плащане).

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STRIPE_API = "https://api.stripe.com/v1/checkout/sessions";
const REQ_ID = /^РЕЯ-[2-9A-HJ-NP-Z]{5}$/;
const SESSION_ID = /^cs_(test|live)_[A-Za-z0-9]+$/;

function siteOrigin(req: Request): string | null {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");
  const origin = req.headers.get("origin");
  return origin && /^https?:\/\//.test(origin) ? origin : null;
}

interface Body {
  requestId?: unknown;
  code?: unknown;
  pack?: unknown;
  email?: unknown;
  studentName?: unknown;
}

export async function POST(req: Request) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return NextResponse.json({ error: "Картовите плащания не са конфигурирани." }, { status: 501 });

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Невалидна заявка." }, { status: 400 });
  }

  const requestId = typeof body.requestId === "string" ? body.requestId : "";
  const code = typeof body.code === "string" ? body.code : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const studentName = typeof body.studentName === "string" ? body.studentName.trim().slice(0, 80) : "";
  const pack = Number(body.pack) || 1;

  if (!REQ_ID.test(requestId)) return NextResponse.json({ error: "Невалиден номер на заявка." }, { status: 400 });
  if (!/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: "Невалиден имейл." }, { status: 400 });
  if (studentName.length < 3) return NextResponse.json({ error: "Липсва име на ученика." }, { status: 400 });

  const item = lookupCode(code);
  if (!item) return NextResponse.json({ error: "Няма активен курс с този код." }, { status: 400 });
  const amount = item.kind === "пробен изпит" ? examPackagePrice(Math.min(6, Math.max(1, pack))) : item.amount;
  if (amount == null || amount <= 0) return NextResponse.json({ error: "Сумата за този курс не е обявена." }, { status: 400 });

  const origin = siteOrigin(req);
  if (!origin) return NextResponse.json({ error: "Неизвестен произход на заявката." }, { status: 400 });

  const reference = paymentReference(item.code, studentName);
  const name = item.kind === "пробен изпит" ? `${item.title} — пакет ${pack}` : item.title;
  const params = new URLSearchParams({
    mode: "payment",
    customer_email: email,
    client_reference_id: requestId,
    locale: "bg",
    success_url: `${origin}/zapisvane?checkout=success&req=${encodeURIComponent(requestId)}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/zapisvane?checkout=cancel&req=${encodeURIComponent(requestId)}`,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": ACADEMY.currency.code.toLowerCase(),
    "line_items[0][price_data][unit_amount]": String(Math.round(amount * 100)),
    "line_items[0][price_data][product_data][name]": `${item.code} · ${name}`.slice(0, 250),
    "payment_intent_data[description]": reference,
    "metadata[requestId]": requestId,
    "metadata[code]": item.code,
    "metadata[reference]": reference,
  });

  const res = await fetch(STRIPE_API, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Idempotency-Key": `checkout-${requestId}`,
    },
    body: params,
  });
  const data = (await res.json().catch(() => ({}))) as { id?: string; url?: string; error?: { message?: string } };
  if (!res.ok || !data.url || !data.id) {
    return NextResponse.json({ error: "Платежният оператор отказа сесията." }, { status: 502 });
  }
  return NextResponse.json({ id: data.id, url: data.url });
}

export async function GET(req: Request) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return NextResponse.json({ error: "Картовите плащания не са конфигурирани." }, { status: 501 });
  const sessionId = new URL(req.url).searchParams.get("session_id") ?? "";
  if (!SESSION_ID.test(sessionId)) return NextResponse.json({ error: "Невалидна сесия." }, { status: 400 });

  const res = await fetch(`${STRIPE_API}/${sessionId}`, { headers: { Authorization: `Bearer ${key}` } });
  if (!res.ok) return NextResponse.json({ error: "Сесията не е намерена." }, { status: 404 });
  const data = (await res.json()) as { payment_status?: string; status?: string; client_reference_id?: string };
  const paymentStatus = data.payment_status === "paid" ? "платено" : data.status === "open" ? "очаква" : "в_проверка";
  return NextResponse.json({ paymentStatus, requestId: data.client_reference_id ?? null });
}
