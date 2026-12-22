import type { Grade } from "@/types";

// Учебни пътеки за блока „Път към целта“ и примерни задачи за ученическия профил.
// Напредъкът по тема се изчислява от оценките с това име на тема (StudentView).

export interface Track {
  id: string;
  label: string;
  goal: string;
  topics: string[];
}

const NVO_TOPICS = [
  "Рационални числа",
  "Цели изрази",
  "Формули за съкратено умножение",
  "Разлагане на множители",
  "Уравнения с модули",
  "Неравенства",
  "Еднакви триъгълници",
  "Равнобедрен триъгълник",
  "Текстови задачи — движение",
  "Вероятности и статистика",
];

const COMPETITION_TOPICS = ["Аритметика и пресмятане", "Текстови задачи", "Геометрия — фигури и периметър", "Логически задачи", "Комбинаторика"];

const CURRENT: Record<Grade, string[]> = {
  2: ["Събиране и изваждане до 100", "Умножение и деление", "Текстови задачи", "Мерни единици", "Геометрични фигури"],
  3: ["Числата до 1000", "Писмено умножение и деление", "Текстови задачи", "Дроби — първи стъпки", "Периметър"],
  4: ["Многоцифрени числа", "Действия с многоцифрени числа", "Текстови задачи", "Лице на правоъгълник", "Логически задачи"],
  6: ["Степени", "Рационални числа", "Пропорции и проценти", "Уравнения", "Ъгли и триъгълници"],
  7: NVO_TOPICS.slice(0, 7),
};

export function tracksFor(grade: Grade): Track[] {
  const current: Track = { id: "current", label: `Текущ клас (${grade} клас)`, goal: "Сигурна основа по програмата за класа", topics: CURRENT[grade] };
  if (grade === 7) return [{ id: "nvo", label: "НВО по математика", goal: "Подготовка за НВО в края на 7 клас", topics: NVO_TOPICS }, current];
  if (grade === 4 || grade === 3 || grade === 2)
    return [{ id: "competition", label: "Състезателна математика", goal: grade === 4 ? "Кандидатстване след 4 клас" : "Математически състезания", topics: COMPETITION_TOPICS }, current];
  return [current, { id: "nvo", label: "Към НВО в 7 клас", goal: "Ранен старт на подготовката за НВО", topics: NVO_TOPICS }];
}

// ——— Примерни задачи с незабавно обяснение ———

export type PracticeTask =
  | {
      id: string;
      type: "choice";
      topic: string;
      prompt: string;
      options: { id: string; text: string; why: string }[];
      correct: string;
      explanation: string;
    }
  | {
      id: string;
      type: "number";
      topic: string;
      prompt: string;
      answer: number;
      unit?: string;
      explanation: string;
      hint: string;
    };

const TASKS_7: PracticeTask[] = [
  {
    id: "abs-1",
    type: "choice",
    topic: "Уравнения с модули",
    prompt: "Решете уравнението |x − 3| = 5.",
    options: [
      { id: "a", text: "x = 8", why: "Това е само едното решение. Модулът е 5 и когато x − 3 = −5." },
      { id: "b", text: "x = 8 или x = −2", why: "" },
      { id: "c", text: "x = −2", why: "Това е само второто решение — пропуснат е случаят x − 3 = 5." },
      { id: "d", text: "x = 2 или x = −8", why: "Знакът е обърнат: решавате |x + 3| = 5, а не |x − 3| = 5." },
    ],
    correct: "b",
    explanation: "|a| = 5 означава a = 5 или a = −5. Значи x − 3 = 5 → x = 8, или x − 3 = −5 → x = −2.",
  },
  {
    id: "speed-1",
    type: "number",
    topic: "Текстови задачи — движение",
    prompt: "Велосипедист изминава 27 km за 1 h и 30 min. Каква е средната му скорост в km/h?",
    answer: 18,
    unit: "km/h",
    hint: "Превърнете 1 h 30 min в часове.",
    explanation: "1 h 30 min = 1,5 h. v = s : t = 27 : 1,5 = 18 km/h.",
  },
];

const TASKS_4: PracticeTask[] = [
  {
    id: "consec-1",
    type: "number",
    topic: "Текстови задачи",
    prompt: "Сборът на три последователни естествени числа е 48. Кое е най-голямото от тях?",
    answer: 17,
    hint: "Средното число е една трета от сбора.",
    explanation: "Ако средното е n, сборът е (n − 1) + n + (n + 1) = 3n = 48, значи n = 16 и най-голямото е 17.",
  },
  {
    id: "perim-1",
    type: "choice",
    topic: "Геометрия — фигури и периметър",
    prompt: "Правоъгълник има периметър 30 cm и дължина 9 cm. Каква е ширината му?",
    options: [
      { id: "a", text: "21 cm", why: "Извадихте дължината от целия периметър, но периметърът съдържа две дължини и две ширини." },
      { id: "b", text: "6 cm", why: "" },
      { id: "c", text: "12 cm", why: "30 : 2 = 15 е сборът от дължина и ширина — остава да извадите 9." },
      { id: "d", text: "3 cm", why: "Проверете: 2 · (9 + 3) = 24, не 30." },
    ],
    correct: "b",
    explanation: "Дължина + ширина = 30 : 2 = 15 cm, значи ширината е 15 − 9 = 6 cm.",
  },
];

const TASKS_OTHER: PracticeTask[] = [
  {
    id: "frac-1",
    type: "choice",
    topic: "Дроби",
    prompt: "Кое е по-голямо: 3/4 или 5/8?",
    options: [
      { id: "a", text: "3/4", why: "" },
      { id: "b", text: "5/8", why: "5 > 3, но знаменателите са различни — приведете към общ знаменател: 3/4 = 6/8." },
      { id: "c", text: "Равни са", why: "3/4 = 6/8, а 6/8 ≠ 5/8." },
    ],
    correct: "a",
    explanation: "3/4 = 6/8, а 6/8 > 5/8. Затова 3/4 е по-голямото.",
  },
  {
    id: "sum-1",
    type: "number",
    topic: "Текстови задачи",
    prompt: "В кутия има 36 молива — червени и сини. Червените са два пъти повече от сините. Колко са сините?",
    answer: 12,
    hint: "Ако сините са 1 част, червените са 2 части — общо 3 части.",
    explanation: "3 части = 36, значи 1 част = 12. Сините са 12, червените — 24.",
  },
];

export function tasksFor(grade: Grade): PracticeTask[] {
  if (grade === 7) return TASKS_7;
  if (grade === 4) return TASKS_4;
  return TASKS_OTHER;
}

// ——— Шаблони за рецензии (TeacherView) ———

export const REVIEW_TEMPLATES: { id: string; label: string; review: string; recommendation?: string; tone: "plus" | "minus" }[] = [
  { id: "logic", label: "Силна логика", review: "Логиката на решенията е ясна и последователна.", tone: "plus" },
  { id: "layout", label: "Отлично оформление", review: "Отлично оформление — данни, формула, решение и отговор са на място.", tone: "plus" },
  {
    id: "units",
    label: "Пропуска мерни единици",
    review: "Пропуска мерни единици в отговорите.",
    recommendation: "Във всяка задача огради отговора заедно с мерната единица.",
    tone: "minus",
  },
  {
    id: "drawing",
    label: "Нужда от по-ясен чертеж",
    review: "Чертежите са неточни или липсват.",
    recommendation: "При всяка геометрична задача — чертеж с линийка и отбелязани дадени.",
    tone: "minus",
  },
  {
    id: "calc",
    label: "Сметни грешки",
    review: "Идеята е вярна, но допуска изчислителни грешки.",
    recommendation: "След всяка задача — проверка с обратното действие или заместване.",
    tone: "minus",
  },
  {
    id: "proof",
    label: "Непълна обосновка",
    review: "Решенията са верни, но обосновката е непълна.",
    recommendation: "Записвай защо правиш всяка стъпка — по едно изречение.",
    tone: "minus",
  },
];
