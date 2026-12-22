import { COURSES } from "@/data/courses";
import { EXAM_PACKAGES, MOCK_EXAMS } from "@/data/exams";
import type { Course, CourseGroup, Grade } from "@/types";

// ЕДИНСТВЕН източник на истина за кодове, имена и цени на курсове и пробни изпити.
// Използва се от публичните страници, записването (Enrollment.tsx) и /api/checkout,
// така че сумата, която родителят вижда, и сумата, която сървърът таксува, са една и съща.

export interface CatalogItem {
  code: string;
  kind: "курс" | "пробен изпит";
  title: string;
  detail: string;
  grades: Grade[];
  /** Сума за едно плащане (месец/урок/изпит) във валутата от ACADEMY.currency. */
  amount: number | null;
  unit: string;
  courseId?: string;
}

// ——— Нормализиране на кодове ———

/** Латински букви, които изглеждат като кирилски, се приравняват към кирилица („E07“ → „Е07“). */
export function normalize(code: string): string {
  const map: Record<string, string> = { E: "Е", A: "А", O: "О", P: "Р", C: "С", T: "Т", H: "Н", K: "К", M: "М", X: "Х", B: "В" };
  return code
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "")
    .replace(/[EAOPCTHKMXB]/g, (c) => map[c] ?? c);
}

/** Транслитерация на латиница към кирилица за търсене („g1-02-l“ → „Г1-02-Л“, „4-1-pi-o“ → „4-1-ПИ-О“). */
const TRANSLIT: Record<string, string> = {
  A: "А", B: "Б", V: "В", G: "Г", D: "Д", E: "Е", Z: "З", I: "И", J: "Й", K: "К", L: "Л", M: "М", N: "Н",
  O: "О", P: "П", R: "Р", S: "С", T: "Т", U: "У", F: "Ф", H: "Х", C: "Ц", Y: "Ъ", W: "В", Q: "Я", X: "Х",
};

export function codeVariants(query: string): string[] {
  const up = query.trim().toUpperCase().replace(/\s+/g, "");
  if (!up) return [];
  return Array.from(new Set([normalize(query), up.replace(/[A-Z]/g, (c) => TRANSLIT[c] ?? c)]));
}

// ——— Цени ———

/** Такса за конкретна група: собствената ѝ цена или базовата цена на курса. */
export function groupPrice(course: Course, group: CourseGroup): number | null {
  return group.price ?? course.price;
}

/** Минимална и максимална такса по групите на курса (null, ако не е обявена). */
export function priceRange(course: Course): { min: number; max: number } | null {
  const prices = (course.groups.length ? course.groups.map((g) => groupPrice(course, g)) : [course.price]).filter(
    (p): p is number => p != null,
  );
  if (!prices.length) return null;
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

/** Цени по клас за курсове, при които таксата зависи от класа (напр. летните групи). */
export function pricesByGrade(course: Course): { grade: Grade; price: number }[] {
  const out = new Map<Grade, number>();
  for (const g of course.groups) {
    const price = groupPrice(course, g);
    const m = g.code.match(/-0?(\d)-/);
    const grade = m ? (Number(m[1]) as Grade) : undefined;
    if (price != null && grade && course.grades.includes(grade)) out.set(grade, price);
  }
  return [...out].map(([grade, price]) => ({ grade, price }));
}

export function examPackagePrice(count: number): number | null {
  return EXAM_PACKAGES.find((p) => p.count === count)?.price ?? null;
}

// ——— Каталог ———

function buildCatalog(): CatalogItem[] {
  const courses: CatalogItem[] = COURSES.filter((c) => c.status === "потвърден").flatMap((course) =>
    course.groups.map((group) => ({
      code: group.code,
      kind: "курс" as const,
      title: course.title,
      detail: [group.label, group.sessions.map((s) => `${s.day} ${s.from}–${s.to}`).join(", ")].filter(Boolean).join(" · "),
      grades: course.grades,
      amount: groupPrice(course, group),
      unit: course.priceUnit,
      courseId: course.id,
    })),
  );
  const exams: CatalogItem[] = MOCK_EXAMS.map((e) => ({
    code: e.code,
    kind: "пробен изпит" as const,
    title: `Пробен изпит за ${e.grade} клас`,
    detail: `${e.title} · ${e.month}`,
    grades: [e.grade],
    amount: examPackagePrice(1),
    unit: "изпит",
  }));
  return [...courses, ...exams];
}

/** Изчислява се веднъж при зареждане на модула — данните са статични. */
const CATALOG: readonly CatalogItem[] = buildCatalog();

export function allCatalog(): readonly CatalogItem[] {
  return CATALOG;
}

export function lookupCode(code: string): CatalogItem | undefined {
  const n = normalize(code);
  return CATALOG.find((c) => normalize(c.code) === n);
}

/**
 * Сума за плащане по код (и брой изпити при пробни изпити).
 * Единствената функция, по която се определя сумата — в браузъра и на сървъра.
 */
export function quote(code: string, pack?: number): { item: CatalogItem; amount: number | null; pack?: number } | null {
  const item = lookupCode(code);
  if (!item) return null;
  if (item.kind === "пробен изпит") {
    const count = Math.min(6, Math.max(1, Math.round(pack ?? 1)));
    return { item, amount: examPackagePrice(count), pack: count };
  }
  return { item, amount: item.amount };
}
