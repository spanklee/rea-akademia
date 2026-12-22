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

## Дизайн система

- **Токени** в `app/globals.css` (`@theme`): цветове, повърхности (`card`, `paper`, `night`), радиуси (`--radius-card/panel`),
  типографска скала (`text-display`, `text-h1`, `text-h2`, `text-lead`) и многослойни светлосенки
  (`--shadow-ambient` + `--shadow-key` + `--shadow-highlight` → `shadow-soft` / `shadow-lift`; `.paper` за „хартиени“ блокове).
- **Визуални режими** чрез `<html data-mode>`: *Дневен кабинет* (по подразбиране), *Вечерен фокус* (`evening`), *Висок контраст* (`contrast`).
  Превключвателят е в хедъра (≥1280 px), мобилното меню, футъра и „Дневник“; изборът се пази в localStorage и се прилага преди първото
  рисуване (`MODE_BOOT_SCRIPT` в `lib/mode.ts`). При `prefers-contrast: more` по подразбиране се включва високият контраст.
- **Движение**: `MotionConfig reducedMotion="user"` (`components/Providers.tsx`), `Reveal` (scroll reveal с `viewport={{ once: true, amount: "some" }}`),
  `TabPills` (табове с layout transition). Анимират се само `opacity`/`transform`.
- **Чертожни сетки** `.bg-grid` / `.bg-grid-fine`, отчетлив фокус (3 px; в контрастен режим черно + жълто), `tabular-nums` за `.num`, таблици и прогрес барове.

## 3D сцена (`components/site/HeroScene.tsx`)

- Режими *Геометрия / Вълна / Симетрия* — бутони под сцената, клик върху сцената (следващ режим) и плъзгане (завъртане).
- Осветление: hemisphere fill, топъл key light със сенки (PCF + `shadow-radius`), студен rim light, contact shadow (`shadowMaterial`);
  материали `meshPhysicalMaterial` с грапавост ≈ 0.6, без метал и с лек sheen.
- Fallback към статична SVG композиция при: `prefers-reduced-motion`, мобилно устройство, липса на WebGL, ≤ 2 ядра / ≤ 2 GB памет /
  Save-Data, бавни кадри (> 45 ms средно), загубен WebGL контекст или грешка (ErrorBoundary). При unmount рендерерът се освобождава
  (`renderLists.dispose`, `dispose`, `forceContextLoss`).
- **За тест на слаба машина** добавете `?3d=1` към адреса — 3D се включва въпреки проверките за хардуер и кадри.

## Зависимости и съвместимост

| Пакет | Версия | Бележка |
|---|---|---|
| `react`, `react-dom` | `~19.3.1` | **Заключено под 19.4**: `@react-three/fiber@9.8` изисква `react >=19 <19.4`. |
| `@react-three/fiber` | `^9.8.2` | В dev конзолата се вижда `THREE.Clock: deprecated` — идва от fiber, безвредно. |
| `three`, `@types/three` | `~0.188.0` | `PCFSoftShadowMap` е премахнат в 0.18x → ползваме `PCFShadowMap` + `shadow-radius`. |
| `framer-motion` | `^15.0.3` | Поддържа React 18/19. |
| `next` | `^16.5.3` | `next typegen` + `tsc --noEmit` минават. |

Хидратация: 3D сцената е само клиентска (`dynamic(..., { ssr: false })`), изборът на режим се прилага преди хидратация
(`suppressHydrationWarning` на `<html>`), годината във футъра е с `suppressHydrationWarning`. Проверено в `next dev` — без предупреждения за хидратация.

## Единен каталог на цените

`lib/catalog.ts` е единственият източник на кодове, имена и суми: `quote(code, pack)` се ползва от записването и от `/api/checkout`,
`priceRange()` / `pricesByGrade()` — от страниците. `data/courses.ts` съдържа само данни (такса на курс и по група — `group.price`).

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

## „Дневник“: вход и регистрация (демо)

- **Вход / Регистрация** на `/portal`. Регистрация е възможна като ученик (клас), учител (предмет) или родител (свързва се с профил на дете по имейл или създава нов).
- Учителите получават статус „чака одобрение“; администраторът ги одобрява и им зачислява групи в раздел „Акаунти“. В демо режима има бутон „Активирай за тест“.
- Администратор не може да се регистрира — само вход (`admin@demo.rea`) или тестовият демо бутон.
- Акаунтите се пазят в localStorage **без пароли** — само име, имейл, роля и статус. В продукция: Supabase Auth.
- Ученическият профил има тренд графики (оценки и пробни изпити) и „Печат на справка“ (print стилове в `globals.css`).
- Администраторът може да изтегли заявките като CSV (`;` и BOM за Excel на български) или да ги копира.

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
Окончателното потвърждение идва от webhook-а `POST /api/stripe-webhook` (проверка на подписа със `STRIPE_WEBHOOK_SECRET`).
Договорът, статусите (вкл. `в_проверка`) и стъпките за родителя са описани в **`docs/stripe-webhook.md`**.

API файлът е с разширение `.api.ts` и се включва само при сървърен build (`pageExtensions` в `next.config.ts`).

## Supabase Storage

Задайте в `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

и създайте bucket `enrollments` с политика за INSERT. Без ключове качването работи в mock режим.

## Какво остава за продукция

- Образците `public/dokumenti/*.pdf` се генерират от `python3 scripts/make-templates.py` — текстът на декларацията трябва да бъде прегледан от администратора на лични данни. Ако файл липсва, сайтът показва заместващ текст вместо счупен линк.
- Текстът за подбора на преподавателите в `data/methodology.ts` (`TEAM.confirmed = false`) — потвърдете и сменете на `true`.
- Запис в база в `recordPayment()` на `app/api/stripe-webhook/route.api.ts`.
- Курсовете със статус „очаква потвърждение“ (4 клас, 2/3/6 клас през годината, БЕЛ) — график, кодове и такси.
- Webhook от Stripe и база данни (напр. Supabase) вместо localStorage за заявките.
- Реална автентикация (напр. Supabase Auth) на мястото на демо входа в `components/portal/Portal.tsx`.
