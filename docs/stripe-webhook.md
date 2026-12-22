# Stripe webhook — договор за сървърна верификация

Картовото плащане минава през **Stripe Checkout**. Браузърът никога не вижда данни за карта,
а сумата се изчислява на сървъра от `lib/catalog.ts` (`quote`).

## Поток и статуси

| Момент | Кой | `paymentStatus` |
|---|---|---|
| Заявката е подадена, пренасочване към Stripe | `POST /api/checkout` | `очаква` |
| Родителят се връща на `/zapisvane?checkout=success&req=…&session_id=…` | браузър | `в_проверка` |
| Браузърът пита `GET /api/checkout?session_id=…` | сървър → Stripe | `платено`, ако `payment_status = paid` |
| Stripe изпраща webhook (окончателно) | `POST /api/stripe-webhook` | `платено` / `в_проверка` / `очаква` |
| Родителят прекъсва плащането | `checkout=cancel` | остава `очаква` |

`в_проверка` означава: *Stripe е приел плащането, но окончателното потвърждение още не е записано*.
На страницата родителят вижда ясно: „не плащайте повторно“, очакван срок и контакт, плюс бутон
„Провери статуса отново“ (`components/enroll/PaymentNextStep.tsx`).

**Източник на истината е webhook-ът.** Връщането в браузъра може да не се случи (затворен таб, слаба връзка).

## Минимален договор

**Endpoint:** `POST /api/stripe-webhook` (`app/api/stripe-webhook/route.api.ts`)

**Заглавка:** `Stripe-Signature: t=<unix>,v1=<hex>` — HMAC-SHA256 от `"<t>.<raw body>"` със
`STRIPE_WEBHOOK_SECRET`; допуск ±300 s; сравнение с `timingSafeEqual`. Невалиден подпис → `400`.

**Абонирани събития и съответствие:**

| Събитие | `paymentStatus` |
|---|---|
| `checkout.session.completed` с `payment_status = "paid"` | `платено` |
| `checkout.session.completed` с `payment_status = "unpaid"` | `в_проверка` |
| `checkout.session.async_payment_succeeded` | `платено` |
| `checkout.session.async_payment_failed` | `очаква` |
| `checkout.session.expired` | `очаква` |

**Връзка със заявката:** `client_reference_id` (= номер на заявката „РЕЯ-XXXXX“), резервно `metadata.requestId`.
`/api/checkout` задава и двете, както и `metadata.code` и `metadata.reference`.

**Отговор:** `200 {"received": true, ...}` за всяко валидно събитие (и за непознатите — за да не се преизпращат).
Грешка при запис → `500`, Stripe ще опита отново.

**Идемпотентност:** пазете `event.id`; повторно събитие не променя записа. Статус `платено` не се връща към по-нисък.

**Проверка на сумата:** при запис сравнете `amount_total` (в стотинки/центове) и `currency`
със `quote(code, pack)` от `lib/catalog.ts`; при разлика маркирайте заявката за ръчна проверка.

## Конфигурация

```
STRIPE_SECRET_KEY=sk_live_...        # за /api/checkout
STRIPE_WEBHOOK_SECRET=whsec_...      # за /api/stripe-webhook
NEXT_PUBLIC_SITE_URL=https://...     # success/cancel адреси
```

Локално: `stripe listen --forward-to localhost:3000/api/stripe-webhook`.

Записът в база се добавя в `recordPayment()` в `route.api.ts` — днес функцията само логва.
