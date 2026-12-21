import { enrollableCodes, priceForCode } from "@/data/courses";
import { EXAM_PACKAGES, MOCK_EXAMS } from "@/data/exams";
import type { Grade } from "@/types";

// Единно търсене по код — курсове и пробни изпити.

export interface CatalogItem {
  code: string;
  kind: "курс" | "пробен изпит";
  title: string;
  detail: string;
  grades: Grade[];
  /** Сума за първото плащане (месец/урок/изпит). */
  amount: number | null;
  unit: string;
}

function normalize(code: string): string {
  // Латински букви, които изглеждат като кирилски, се приравняват към кирилица.
  const map: Record<string, string> = { E: "Е", A: "А", O: "О", P: "Р", C: "С", T: "Т", H: "Н", K: "К", M: "М", X: "Х", B: "В" };
  return code
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "")
    .replace(/[EAOPCTHKMXB]/g, (c) => map[c] ?? c);
}

export function allCatalog(): CatalogItem[] {
  const courses: CatalogItem[] = enrollableCodes().map(({ code, course, group }) => ({
    code,
    kind: "курс",
    title: course.title,
    detail: [group.label, group.sessions.map((s) => `${s.day} ${s.from}–${s.to}`).join(", ")].filter(Boolean).join(" · "),
    grades: course.grades,
    amount: priceForCode(code),
    unit: course.priceUnit,
  }));
  const exams: CatalogItem[] = MOCK_EXAMS.map((e) => ({
    code: e.code,
    kind: "пробен изпит",
    title: `Пробен изпит за ${e.grade} клас`,
    detail: `${e.title} · ${e.month}`,
    grades: [e.grade],
    amount: EXAM_PACKAGES[0]?.price ?? null,
    unit: "изпит",
  }));
  return [...courses, ...exams];
}

export function lookupCode(code: string): CatalogItem | undefined {
  const n = normalize(code);
  return allCatalog().find((c) => normalize(c.code) === n);
}

export function examPackagePrice(count: number): number | null {
  return EXAM_PACKAGES.find((p) => p.count === count)?.price ?? null;
}
