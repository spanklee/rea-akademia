// Маршрути на сайта и пътища до статични файлове.
// В режим „преглед“ (NEXT_PUBLIC_PREVIEW=1) сайтът е набор от самостоятелни HTML файлове,
// затова връзките са относителни („kursove.html“), а не абсолютни („/kursove“).

export const IS_PREVIEW = process.env.NEXT_PUBLIC_PREVIEW === "1";

export type Route =
  | "/"
  | "/kursove"
  | "/probni-izpiti"
  | "/paketi"
  | "/skoro"
  | "/zapisvane"
  | "/kontakti"
  | "/vaprosi"
  | "/portal";

/** Основна навигация на публичния сайт (подредба в хедъра). */
export const SITE_NAV: { route: Route; label: string }[] = [
  { route: "/kursove", label: "Курсове" },
  { route: "/probni-izpiti", label: "Пробни изпити" },
  { route: "/paketi", label: "Пакети" },
  { route: "/skoro", label: "Скоро" },
  { route: "/kontakti", label: "Контакти" },
  { route: "/vaprosi", label: "Въпроси" },
];

export interface HrefOptions {
  query?: Record<string, string | number | undefined | null>;
  hash?: string;
}

export function href(route: Route, opts: HrefOptions = {}): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(opts.query ?? {})) {
    if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  }
  const qs = q.toString() ? `?${q.toString()}` : "";
  const h = opts.hash ? `#${opts.hash}` : "";
  if (IS_PREVIEW) {
    const file = route === "/" ? "index.html" : `${route.slice(1)}.html`;
    return file + qs + h;
  }
  return route + qs + h;
}

export function asset(path: string): string {
  const clean = path.replace(/^\//, "");
  return IS_PREVIEW ? clean : `/${clean}`;
}

/** Предаване на избран код/пакет към страницата за записване (резервен канал, ако query параметрите се изгубят). */
const HANDOFF_KEY = "rea:enroll-handoff";

export function enrollHref(code?: string, pack?: number): string {
  try {
    if (code || pack) window.sessionStorage.setItem(HANDOFF_KEY, JSON.stringify({ code, pack }));
  } catch {
    /* без sessionStorage остават само query параметрите */
  }
  return href("/zapisvane", { query: { code, pack } });
}

export function readEnrollHandoff(): { code?: string; pack?: number } {
  const out: { code?: string; pack?: number } = {};
  try {
    const raw = window.sessionStorage.getItem(HANDOFF_KEY);
    if (raw) {
      const v = JSON.parse(raw) as { code?: string; pack?: number };
      if (typeof v.code === "string") out.code = v.code;
      if (typeof v.pack === "number") out.pack = v.pack;
      window.sessionStorage.removeItem(HANDOFF_KEY);
    }
  } catch {
    /* пропускаме */
  }
  const sp = new URLSearchParams(window.location.search);
  const code = sp.get("code");
  const pack = Number(sp.get("pack"));
  if (code) out.code = code;
  if (pack >= 1 && pack <= 6) out.pack = pack;
  return out;
}
