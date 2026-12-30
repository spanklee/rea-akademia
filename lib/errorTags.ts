import type { Assignment, ErrorTag } from "@/types";

// Типове грешки при учителски преглед — един клик в TeacherAssignments, видими за ученика
// и обобщени в „Карта на грешките“.

export const ERROR_TAGS: Record<ErrorTag, { label: string; hint: string; practiceTopic: string }> = {
  calc: { label: "Изчислителна", hint: "Провери сметките стъпка по стъпка — особено знаците и дробите.", practiceTopic: "Дроби" },
  units: { label: "Мерни единици", hint: "Преди сметката приведи всичко в еднакви мерни единици (min → h, cm → m).", practiceTopic: "Текстови задачи — движение" },
  condition: { label: "Условие", hint: "Подчертай какво е дадено и какво се търси, преди да започнеш.", practiceTopic: "Текстови задачи" },
  drawing: { label: "Чертеж", hint: "Начертай фигурата и отбележи равните елементи с чертички.", practiceTopic: "Геометрия — фигури и периметър" },
  reasoning: { label: "Обосновка", hint: "Пиши защо е вярна всяка стъпка — в Част 2 се оценява и обосновката.", practiceTopic: "Уравнения с модули" },
  notation: { label: "Запис", hint: "Подреден запис: данни → формула → заместване → отговор с мерна единица.", practiceTopic: "Текстови задачи" },
};

export const ERROR_TAG_IDS = Object.keys(ERROR_TAGS) as ErrorTag[];

export interface LedgerRow {
  tag: ErrorTag;
  count: number;
  /** Темите, в които се е появила грешката — най-честата първа. */
  topics: string[];
  last: string;
}

/** „Карта на грешките“: най-честите тагове от прегледаните задачи на ученика. */
export function errorLedger(items: Assignment[]): LedgerRow[] {
  const by = new Map<ErrorTag, { count: number; topics: Map<string, number>; last: string }>();
  for (const a of items) {
    if (a.status !== "reviewed" || !a.errorTags?.length) continue;
    for (const t of a.errorTags) {
      const row = by.get(t) ?? { count: 0, topics: new Map(), last: "" };
      row.count += 1;
      row.topics.set(a.topic, (row.topics.get(a.topic) ?? 0) + 1);
      const when = a.reviewedAt ?? a.dueDate;
      if (when > row.last) row.last = when;
      by.set(t, row);
    }
  }
  return [...by.entries()]
    .map(([tag, r]) => ({ tag, count: r.count, last: r.last, topics: [...r.topics.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t) }))
    .sort((a, b) => b.count - a.count || b.last.localeCompare(a.last));
}
