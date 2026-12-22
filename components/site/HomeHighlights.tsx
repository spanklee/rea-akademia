import { AppLink } from "@/components/ui/AppLink";
import { Reveal } from "@/components/ui/Reveal";
import { Illustration } from "@/components/ui/Illustration";
import { ACADEMY } from "@/data/academy";
import { COURSES } from "@/data/courses";
import { EXAM_PACKAGES, MOCK_EXAMS } from "@/data/exams";
import { formatMoney } from "@/lib/format";
import { priceRange } from "@/lib/catalog";
import { href, type Route } from "@/lib/paths";
import type { IllustrationName } from "@/types";

// Начална страница: резюме, акценти и бързи входове към отделните страници.
// Всички стойности се изчисляват от data/, за да няма разминавания.

const nvo = COURSES.find((c) => c.id === "math-7-nvo-group");
const summer = COURSES.find((c) => c.id === "math-summer-group");
const bestPack = EXAM_PACKAGES[EXAM_PACKAGES.length - 1];
const perExam = bestPack ? Math.round((bestPack.price / bestPack.count) * 100) / 100 : null;
const confirmed = COURSES.filter((c) => c.status === "потвърден").length;

const HIGHLIGHTS: { title: string; value: string; text: string; route: Route; hash?: string; ill: IllustrationName; tone: string }[] = [
  {
    title: "НВО за 7 клас",
    value: `${formatMoney(nvo ? (priceRange(nvo)?.min ?? null) : null)} / месец`,
    text: `${nvo?.groups.length ?? 0} групи в неделя · ${nvo?.period ?? ""}`,
    route: "/kursove",
    ill: "angle",
    tone: "bg-lavender-soft",
  },
  {
    title: "Пробни изпити",
    value: `${MOCK_EXAMS.length} в годината`,
    text: `За 4 и 7 клас · в пакет от ${formatMoney(perExam)} на изпит`,
    route: "/probni-izpiti",
    ill: "pencil-ellipse",
    tone: "bg-mint-soft",
  },
  {
    title: "Летни курсове",
    value: "юли и август",
    text: summer?.period ?? "",
    route: "/kursove",
    hash: "leto",
    ill: "cross-circles",
    tone: "bg-lime-soft",
  },
];

const ENTRIES: { route: Route; title: string; text: string; ill: IllustrationName; hash?: string }[] = [
  { route: "/kursove", title: "Курсове", text: `${confirmed} активни програми с филтри по клас и формат`, ill: "half-circles" },
  { route: "/probni-izpiti", title: "Пробни изпити", text: "График по месеци и формат на изпита", ill: "sine-wave" },
  { route: "/paketi", title: "Пакети", text: "Сравнение на форматите и калкулатор", ill: "pythagoras-a" },
  { route: "/zapisvane", title: "Записване", text: "3 стъпки онлайн — превод или карта", ill: "nested-circles" },
  { route: "/skoro", title: "Скоро", text: "Информатика, роботика, AI, езици", ill: "arcs" },
  { route: "/kontakti", title: "Контакти", text: `${ACADEMY.address.district} · ${ACADEMY.hours}`, ill: "summer-arcs" },
];

export function HomeHighlights() {
  return (
    <>
      <section aria-labelledby="akcenti-title" className="bg-card py-16 sm:py-20">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 id="akcenti-title" className="text-[clamp(1.6rem,3vw,2.3rem)] font-bold leading-tight">
                Накратко за „Рея“
              </h2>
              <p className="mt-3 text-[17px] leading-relaxed text-ink-3">
                Подготвяме ученици от 2 до 7 клас по математика — за състезания, за кандидатстване след 4 клас и за НВО след 7 клас.
                Учебните материали са включени в цената, а пробните изпити се проверяват по критериите на МОН.
              </p>
            </div>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {HIGHLIGHTS.map((h, i) => (
              <Reveal key={h.title} delay={i * 0.06}>
              <AppLink
                href={href(h.route, { hash: h.hash })}
                className={`group flex h-full flex-col justify-between overflow-hidden rounded-3xl ${h.tone} p-6 ring-1 ring-ink/8 transition-shadow hover:shadow-lift`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-bold text-ink">{h.title}</p>
                    <p className="num mt-2 text-3xl font-bold text-violet-deep">{h.value}</p>
                  </div>
                  <Illustration name={h.ill} className="h-20 w-auto shrink-0 transition-transform group-hover:scale-105" />
                </div>
                <p className="mt-4 text-[15px] text-ink-3">{h.text}</p>
                <span className="mt-4 text-sm font-bold text-violet-deep group-hover:underline">Виж повече →</span>
              </AppLink>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="vhodove-title" className="bg-paper py-16 sm:py-20">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <h2 id="vhodove-title" className="mb-8 text-[clamp(1.6rem,3vw,2.3rem)] font-bold leading-tight">
            Бързи входове
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ENTRIES.map((e, i) => (
              <Reveal as="li" key={e.route} delay={(i % 3) * 0.05}>
                <AppLink
                  href={href(e.route, { hash: e.hash })}
                  className="group flex h-full items-center gap-5 rounded-3xl bg-card p-5 shadow-soft ring-1 ring-ink/8 transition-shadow hover:shadow-lift hover:ring-violet/30"
                >
                  <span className="grid size-20 shrink-0 place-items-center rounded-2xl bg-lilac">
                    <Illustration name={e.ill} className="h-14 w-auto" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-lg font-bold text-ink group-hover:text-violet-deep">{e.title}</span>
                    <span className="mt-1 block text-[15px] leading-snug text-ink-3">{e.text}</span>
                  </span>
                </AppLink>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="stapki-title" className="bg-night py-14 text-white">
        <div className="mx-auto grid max-w-[1240px] items-center gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_auto]">
          <div>
            <h2 id="stapki-title" className="text-[clamp(1.5rem,2.8vw,2.1rem)] font-bold leading-tight">
              Записване онлайн в три стъпки
            </h2>
            <ol className="mt-5 grid gap-3 sm:grid-cols-3">
              {["Код на курса и данни за контакт", "Банков превод или плащане с карта", "Заявление, декларация и платежно"].map((t, i) => (
                <li key={t} className="flex items-center gap-3 rounded-2xl bg-night-2 p-4">
                  <span className="num grid size-9 shrink-0 place-items-center rounded-xl bg-lime font-bold text-on-lime">{i + 1}</span>
                  <span className="text-[15px] text-white">{t}</span>
                </li>
              ))}
            </ol>
          </div>
          <AppLink href={href("/zapisvane")} className="inline-flex min-h-13 items-center justify-center rounded-full bg-lime px-8 text-base font-bold text-on-lime hover:bg-lime-press">
            Започни записване
          </AppLink>
        </div>
      </section>
    </>
  );
}
