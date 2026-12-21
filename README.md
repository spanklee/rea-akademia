# Рея — уебсайт и „Дневник“

Next.js (App Router) · TypeScript · Tailwind CSS 4 · Framer Motion · React Three Fiber (lazy).

## Онлайн преглед (GitHub Pages)

При всеки push в `main` GitHub Actions (`.github/workflows/pages.yml`) проверява типовете, прави статичен build
и го публикува в GitHub Pages на адрес `https://<потребител>.github.io/<хранилище>/`.
Първоначално: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
В Pages няма сървър, затова картовите плащания са в демо режим; за реални плащания вижте „Плащане с карта“ по-долу
(напр. хостинг във Vercel или на собствен Node сървър).

## Стартиране

```bash
npm install
npm run dev          # http://localhost:3000  ·  дневник: /portal
npm run build          # сървърен build (Node) — включва /api/checkout за картови плащания
npm run start          # пуска сървърния build
npm run build:static   # статичен експорт в ./out без API (картата работи в демо режим)
npm run build:preview  # статичен експорт с относителни пътища (kursove.html …) за отваряне като файлове
npm run typecheck
```

## Страници

| Маршрут | Съдържание |
|---|---|
| `/` | Hero + 3D сцена, резюме, акценти, бързи входове |
| `/kursove` | Активни курсове с филтри (`/kursove#leto` включва „Летни курсове“) |
| `/probni-izpiti` | Пробни изпити за 4 и 7 клас — график и формат |
| `/paketi` | Сравнителна таблица и калкулатор за пакети |
| `/skoro` | Бъдещи предмети + „Уведоми ме при старт“ |
| `/zapisvane` | Записване в 3 стъпки; приема `?code=01-07&pack=3` |
| `/kontakti` | Карта, адрес, телефони, безплатна консултация (`#konsultacia`) |
| `/vaprosi` | FAQ и модерирани отзиви |
| `/portal` | Модул „Дневник“ |

Активната страница се маркира с `aria-current="page"` в хедъра и мобилното меню.

## Структура

| Папка | Съдържание |
|---|---|
| `app/` | `page.tsx` (публичен сайт), `portal/page.tsx` (Дневник), `layout.tsx`, `globals.css` (дизайн токени) |
| `components/site` | Хедър, Hero + 3D сцена, курсове с филтри, „Скоро“, пробни изпити, пакети, контакти, FAQ и отзиви |
| `components/enroll` | Записване в 3 стъпки: код → основание за превод → документи + GDPR |
| `components/portal` | Вход, RBAC изгледи: ученик/родител, преподавател, администратор |
| `data/academy.ts` | **Единствен източник** за контакти, IBAN/фирма, валута и срокове |
| `data/courses.ts`, `data/exams.ts`, `data/content.ts` | Курсове, пробни изпити, пакети, бъдещи предмети, FAQ |
| `data/demo-portal.ts` | Демо данни за дневника (измислени имена) |
| `lib/` | `store.tsx` (mock бекенд + localStorage + синхронизация между табове), `auth.ts` (RBAC), `storage.ts` (качване — Supabase Storage или mock), `catalog.ts`, `reference.ts`, `format.ts`, `paths.ts` |
| `public/brand` | Векторни SVG илюстрации, извлечени от „Реа Сайт.pdf“ |

## Плащане с карта (Stripe Checkout)

В стъпка 2 на записването родителят избира „Банков превод“ или „Карта“.

- Сайтът **не** събира номер на карта, срок или CVV — те се въвеждат само в хостнатата страница на Stripe.
- `POST /api/checkout` (`app/api/checkout/route.api.ts`) получава само номер на заявка, код и брой изпити;
  сумата се изчислява на сървъра от `lib/catalog.ts`. Idempotency-Key = номерът на заявката.
- `GET /api/checkout?session_id=…` проверява статуса след връщане от Stripe.
- Заявката пази `paymentMethod: "bank" | "card"` и `paymentStatus: "очаква" | "платено" | "в_проверка"`; администраторът ги вижда и променя.

Конфигурация (`.env.local`):

```
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_SITE_URL=https://rea.example.bg   # за success/cancel адресите
```

Без ключ endpoint-ът връща 501 и сайтът показва демо плащане с бедж „демо/mock плащане“; в статичния преглед е винаги демо.
За продукция добавете Stripe webhook (`checkout.session.completed`), който записва „платено“ в базата.

API файлът е с разширение `.api.ts` и се включва само при сървърен build (`pageExtensions` в `next.config.ts`).

## Supabase Storage

Задайте в `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

и създайте bucket `enrollments` с политика за INSERT. Без ключове качването работи в mock режим.

## Какво остава за продукция

- Образци `public/dokumenti/zayavlenie.pdf` и `public/dokumenti/deklaracia-gdpr.pdf` (линковете вече сочат там).
- Курсовете със статус „очаква потвърждение“ (4 клас, 2/3/6 клас през годината, БЕЛ) — график, кодове и такси.
- Webhook от Stripe и база данни (напр. Supabase) вместо localStorage за заявките.
- Реална автентикация (напр. Supabase Auth) на мястото на демо входа в `components/portal/Portal.tsx`.
