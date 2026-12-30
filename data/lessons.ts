import type { Lesson, LessonMaterial, LessonStatus } from "@/types";

// Mock база на уроците. Всеки урок е вързан към courseId от data/courses.ts
// (същият id, който връща lib/catalog.ts като CatalogItem.courseId).
// Файловете на материалите още не са качени — интерфейсът показва заместващ текст, докато липсват.
// Демо данни: теми и записки са примерни.

const TEACHER = "Елена Маринова (демо)";

function materials(id: string, topic: string): LessonMaterial[] {
  return [
    {
      id: `${id}-board`,
      kind: "board",
      title: "Снимка на дъската",
      description: `Решените на дъската задачи по „${topic}“.`,
      file: `uroci/${id}/dyska.jpg`,
      format: "JPG",
      sizeBytes: 1_240_000 + (id.length % 7) * 83_000,
    },
    {
      id: `${id}-ws`,
      kind: "worksheet",
      title: "Работен лист",
      description: "Задачите от часа с място за решение — за преговор у дома.",
      file: `uroci/${id}/raboten-list.pdf`,
      format: "PDF",
      sizeBytes: 310_000 + (id.length % 5) * 41_000,
    },
    {
      id: `${id}-hw`,
      kind: "homework",
      title: "Домашна работа",
      description: "5 задачи до следващото занятие. Предайте ги на хартия в началото на часа.",
      file: `uroci/${id}/domashna.pdf`,
      format: "PDF",
      sizeBytes: 180_000 + (id.length % 3) * 22_000,
    },
  ];
}

/** Глави на записа: въведение, по една за всяка записка, самостоятелна работа и въпроси. */
function chapters(s: Seed): { at: number; title: string }[] {
  const total = (s.min ?? 210) * 60;
  const inner = s.notes.map((n) => n.replace(/[.:]$/, ""));
  const titles = ["Въведение и цел на урока", ...inner, "Самостоятелна работа", "Въпроси и задачи за вкъщи"];
  return titles.map((title, i) => ({ at: Math.round((total * i) / titles.length / 10) * 10, title }));
}

interface Seed {
  date: string;
  start: string;
  title: string;
  topic: string;
  summary: string;
  notes: string[];
  status?: LessonStatus;
  min?: number;
}

function build(courseId: string, groupCode: string, prefix: string, seeds: Seed[]): Lesson[] {
  return seeds.map((s, i) => {
    const id = `${prefix}-${String(i + 1).padStart(2, "0")}`;
    const status = s.status ?? "ready";
    return {
      id,
      courseId,
      groupCode,
      date: s.date,
      startTime: s.start,
      title: s.title,
      topic: s.topic,
      summary: s.summary,
      status,
      // Няма свързана видео платформа на този етап — плейърът е визуална симулация.
      videoUrl: null,
      durationMin: s.min ?? 210,
      notes: s.notes,
      materials: materials(id, s.topic),
      teacher: TEACHER,
      chapters: chapters(s),
    };
  });
}

const NVO_0107: Seed[] = [
  {
    date: "2026-11-15",
    start: "09:00",
    title: "Формули за съкратено умножение — тренировка",
    topic: "Формули за съкратено умножение",
    summary: "(a ± b)², a² − b² и обратното им приложение при опростяване на изрази.",
    notes: ["(a + b)² = a² + 2ab + b² — средният член е удвоеното произведение.", "a² − b² = (a − b)(a + b) — търси разлика на квадрати.", "Проверявай с числа: замести a = 2, b = 1."],
  },
  {
    date: "2026-11-22",
    start: "09:00",
    title: "Разлагане на множители",
    topic: "Разлагане на множители",
    summary: "Изнасяне пред скоби, групиране и формули — в този ред.",
    notes: ["Първо: има ли общ множител?", "Четири члена → опитай групиране по два.", "Накрая провери с разкриване на скобите."],
  },
  {
    date: "2026-11-29",
    start: "09:00",
    title: "Уравнения с модули",
    topic: "Уравнения с модули",
    summary: "|x − a| = b: два случая, проверка на отговорите и случаят b < 0.",
    notes: ["|A| = b, b > 0 → A = b или A = −b.", "|A| = b, b < 0 → няма решение.", "Записвай отговора като множество: x ∈ {…}."],
  },
  {
    date: "2026-12-06",
    start: "09:00",
    title: "Неравенства и интервали",
    topic: "Неравенства",
    summary: "Решаване, графично представяне и смяна на знака при деление с отрицателно число.",
    notes: ["Делиш на отрицателно → обръщаш знака.", "Отбелязвай отговора на числова ос.", "Кръгче: празно за < >, запълнено за ≤ ≥."],
  },
  {
    date: "2026-12-13",
    start: "09:00",
    title: "Междинен тест във формат НВО + разбор",
    topic: "Текстови задачи — движение",
    summary: "Тест по формата на НВО и подробен разбор на задачите от Част 2.",
    notes: ["Минути → часове: 30 min = 0,5 h.", "Записвай данните и формулата преди сметката.", "В Част 2 се оценява обосновката, не само отговорът."],
  },
  {
    date: "2026-12-20",
    start: "09:00",
    title: "Еднакви триъгълници",
    topic: "Еднакви триъгълници",
    summary: "Трите признака за еднаквост и как се оформя доказателство.",
    status: "processing",
    notes: ["Признаци: ССС, СЪС, ЪСЪ.", "Изписвай кои елементи са равни и защо.", "Чертеж с отбелязани равни елементи."],
  },
  {
    date: "2026-12-22",
    start: "17:00",
    title: "Консултация преди ваканцията",
    topic: "Вероятности и статистика",
    summary: "Въпроси по пройденото и задачи за ваканцията. Включете се от вкъщи.",
    status: "live",
    min: 60,
    notes: ["Подгответе въпросите си предварително.", "Задачите за ваканцията ще бъдат качени след часа."],
  },
];

const NVO_0207: Seed[] = [
  {
    date: "2026-12-13",
    start: "13:00",
    title: "Междинен тест във формат НВО + разбор",
    topic: "Текстови задачи — движение",
    summary: "Тест по формата на НВО и разбор.",
    notes: ["Минути → часове.", "Данни и формула преди сметката."],
  },
  {
    date: "2026-12-20",
    start: "13:00",
    title: "Еднакви триъгълници",
    topic: "Еднакви триъгълници",
    summary: "Признаци за еднаквост.",
    status: "processing",
    notes: ["ССС, СЪС, ЪСЪ."],
  },
];

const SUMMER: Seed[] = [
  { date: "2026-07-07", start: "09:00", title: "Задачи за последователни числа", topic: "Текстови задачи", summary: "Въвеждащ урок.", notes: ["Средното число е една трета от сбора."], min: 150 },
  { date: "2026-07-09", start: "09:00", title: "Периметър и лице", topic: "Геометрия — фигури и периметър", summary: "Правоъгълник и квадрат.", notes: ["P = 2(a + b)."], min: 150 },
];

export const LESSONS: Lesson[] = [
  ...build("math-7-nvo-group", "01-07", "l-0107", NVO_0107),
  ...build("math-7-nvo-group", "02-07", "l-0207", NVO_0207),
  ...build("math-summer-group", "Г1-03-Л", "l-g103", SUMMER),
];
