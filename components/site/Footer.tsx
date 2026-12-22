import { AppLink } from "@/components/ui/AppLink";
import { Illustration, Logo } from "@/components/ui/Illustration";
import { ModeSwitcher } from "@/components/ui/ModeSwitcher";
import { ACADEMY } from "@/data/academy";
import { href, type Route } from "@/lib/paths";

const COLS: { title: string; links: [string, Route, string?][] }[] = [
  { title: "Курсове", links: [["Всички курсове", "/kursove"], ["Летни курсове", "/kursove", "leto"], ["Скоро: нови предмети", "/skoro"]] },
  { title: "Изпити и цени", links: [["Пробни изпити", "/probni-izpiti"], ["Пакети и абонаменти", "/paketi"], ["Записване", "/zapisvane"]] },
  { title: "Академията", links: [["Контакти", "/kontakti"], ["Безплатна консултация", "/kontakti", "konsultacia"], ["Въпроси и отзиви", "/vaprosi"]] },
];

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-sky-soft pt-16">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <div className="grid gap-10 border-b border-ink/15 pb-12 md:grid-cols-[1.3fr_repeat(3,1fr)]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-[15px] leading-relaxed text-ink-3">{ACADEMY.tagline}</p>
            <AppLink href={href("/portal")} className="mt-5 inline-flex min-h-11 items-center rounded-full bg-card px-5 font-semibold text-violet-deep shadow-soft ring-1 ring-violet/20">
              Вход в „Дневник“
            </AppLink>
          </div>
          {COLS.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <p className="font-bold text-violet-deep">{c.title}</p>
              <ul className="mt-3 space-y-2">
                {c.links.map(([label, route, hash]) => (
                  <li key={label}>
                    <AppLink href={href(route, { hash })} className="text-[15px] text-ink hover:text-violet-deep hover:underline">
                      {label}
                    </AppLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 py-8 text-sm text-ink-3">
          <p>
            © <span suppressHydrationWarning>{new Date().getFullYear()}</span> {ACADEMY.company} · {ACADEMY.address.city}, {ACADEMY.address.district} · {ACADEMY.email}
          </p>
          <ModeSwitcher />
          <a href="#top" className="inline-flex items-center gap-2 font-semibold text-violet-deep">
            Нагоре
            <Illustration name="arrow-up" className="size-10" />
          </a>
        </div>
      </div>
    </footer>
  );
}
