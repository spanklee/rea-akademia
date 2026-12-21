import type { Course } from "@/types";

// Курсове. Записите със status „потвърден“ са взети от официалния материал на академията.
// Записите „очаква потвърждение“ показват направлението, но график и такса предстоят —
// за тях сайтът предлага „Уведоми ме“ вместо записване.

const PAYMENT_NOTE = "Таксата за първия месец се заплаща авансово, преди регистрацията.";

export const COURSES: Course[] = [
  {
    id: "math-7-nvo-group",
    subject: "Математика",
    title: "Математика за 7 клас в група — подготовка за НВО",
    summary:
      "Подготовка на седмокласници за Националното външно оценяване по математика в края на VII клас, съобразена с държавните образователни стандарти.",
    grades: [7],
    format: "група",
    season: "учебна година",
    codes: ["01-07", "02-07"],
    groups: [
      { code: "01-07", label: "Група 1", teacher: "г-н Тодор Иванов", sessions: [{ day: "Неделя", from: "09:00", to: "12:30" }] },
      { code: "02-07", label: "Група 2", teacher: "г-жа Оля Шишкова", sessions: [{ day: "Неделя", from: "13:00", to: "16:30" }] },
    ],
    period: "01 октомври – 30 май",
    lessonMinutes: 45,
    price: 240,
    priceUnit: "месец",
    notes: [
      "4 учебни часа по 45 минути, четири пъти месечно, с 3 междучасия по 10 минути.",
      "Учебните материали са включени в цената.",
      PAYMENT_NOTE,
    ],
    registrationWindow: "01 май – 30 август",
    illustration: "angle",
    status: "потвърден",
  },
  {
    id: "math-7-individual",
    subject: "Математика",
    title: "Математика за 7 клас — индивидуални уроци",
    summary: "Индивидуална работа по темите за НВО в 7 клас. Датата и часът се договарят директно с преподавателя.",
    grades: [7],
    format: "индивидуално",
    season: "учебна година",
    codes: ["Е07"],
    groups: [{ code: "Е07", label: "Индивидуално", teacher: "г-н Тодор Иванов", sessions: [] }],
    lessonMinutes: 45,
    price: 25,
    priceUnit: "урок",
    notes: ["Час и дата — по договаряне на телефон 0878 412 158.", "Продължителност на урока: 45 минути."],
    registrationWindow: "целогодишно",
    illustration: "pythagoras-a",
    status: "потвърден",
  },
  {
    id: "math-4-group",
    subject: "Математика",
    title: "Математика за 4 клас — кандидатстване след 4 клас",
    summary:
      "Подготовка за прием в профилирани училища след 4 клас — по формата на математическите състезания, с които се кандидатства.",
    grades: [4],
    format: "група",
    season: "учебна година",
    codes: [],
    groups: [],
    lessonMinutes: 45,
    price: null,
    priceUnit: "месец",
    notes: ["Графикът и таксата се обявяват до 30 септември."],
    registrationWindow: "01 май – 30 август",
    illustration: "sine-wave",
    status: "очаква потвърждение",
  },
  {
    id: "math-236-year",
    subject: "Математика",
    title: "Математика за 2, 3 и 6 клас",
    summary:
      "Целогодишни занимания за затвърждаване на материала и подготовка за състезания — с поглед към кандидатстването след 4 и 7 клас.",
    grades: [2, 3, 6],
    format: "група",
    season: "учебна година",
    codes: [],
    groups: [],
    lessonMinutes: 45,
    price: null,
    priceUnit: "месец",
    notes: ["Графикът и таксата се обявяват до 30 септември."],
    registrationWindow: "01 май – 30 август",
    illustration: "half-circles",
    status: "очаква потвърждение",
  },
  {
    id: "math-summer-group",
    subject: "Математика",
    title: "Летни курсове по математика за завършили 2, 3 и 6 клас",
    summary:
      "След 2 клас — подготовка за състезания; след 3 клас — въвеждащ курс за кандидатстване след 4 клас; след 6 клас — старт на подготовката за НВО в 7 клас.",
    grades: [2, 3, 6],
    format: "група",
    season: "лято",
    codes: ["Г1-02-Л", "Г2-02-Л", "Г1-03-Л", "Г2-03-Л", "Г-06-Л"],
    groups: [
      {
        code: "Г1-02-Л",
        label: "2 клас · Група 1",
        teacher: "г-н Тодор Иванов",
        sessions: [
          { day: "Вторник", from: "09:00", to: "11:30" },
          { day: "Четвъртък", from: "09:00", to: "11:30" },
        ],
      },
      {
        code: "Г2-02-Л",
        label: "2 клас · Група 2",
        teacher: "г-н Тодор Иванов",
        sessions: [
          { day: "Вторник", from: "13:00", to: "15:30" },
          { day: "Четвъртък", from: "13:00", to: "15:30" },
        ],
      },
      {
        code: "Г1-03-Л",
        label: "3 клас · Група 1",
        teacher: "г-н Тодор Иванов",
        sessions: [
          { day: "Понеделник", from: "09:00", to: "11:30" },
          { day: "Сряда", from: "09:00", to: "11:30" },
          { day: "Петък", from: "09:00", to: "11:30" },
        ],
      },
      {
        code: "Г2-03-Л",
        label: "3 клас · Група 2",
        teacher: "г-н Тодор Иванов",
        sessions: [
          { day: "Понеделник", from: "13:00", to: "15:30" },
          { day: "Сряда", from: "13:00", to: "15:30" },
          { day: "Петък", from: "13:00", to: "15:30" },
        ],
      },
      {
        code: "Г-06-Л",
        label: "6 клас · Група",
        teacher: "г-н Тодор Иванов",
        sessions: [
          { day: "Вторник", from: "16:00", to: "18:30" },
          { day: "Четвъртък", from: "16:00", to: "18:30" },
        ],
      },
    ],
    period: "Период 1: 06 – 26 юли · Период 2: 10 – 30 август",
    lessonMinutes: 40,
    price: 380,
    priceUnit: "месец",
    priceByGrade: { 2: 400, 3: 480, 6: 380 },
    notes: [
      "3 учебни часа по 40 минути на занятие, с междучасия по 10 минути.",
      "Учебните материали са включени в цената.",
      PAYMENT_NOTE,
    ],
    registrationWindow: "01 май – 30 юни",
    illustration: "cross-circles",
    status: "потвърден",
  },
  {
    id: "math-summer-individual",
    subject: "Математика",
    title: "Летни индивидуални уроци по математика",
    summary: "Индивидуални уроци през лятото — дата и час се договарят директно с преподавателя.",
    grades: [2, 3, 4, 6, 7],
    format: "индивидуално",
    season: "лято",
    codes: ["ЛИ-01"],
    groups: [{ code: "ЛИ-01", label: "Индивидуално", teacher: "г-н Тодор Иванов", sessions: [] }],
    lessonMinutes: 40,
    price: 25,
    priceUnit: "урок",
    notes: ["Час и дата — по договаряне на телефон 0878 412 158.", "Продължителност на урока: 40 минути."],
    registrationWindow: "01 май – 30 юни",
    illustration: "summer-arcs",
    status: "потвърден",
  },
  {
    id: "bg-7-nvo",
    subject: "Български език",
    title: "Български език и литература за 7 клас — НВО",
    summary:
      "Подготовка за НВО по БЕЛ: езикови задачи, работа с текст и писане на собствен текст по критериите на МОН.",
    grades: [7],
    format: "група",
    season: "учебна година",
    codes: [],
    groups: [],
    lessonMinutes: 45,
    price: null,
    priceUnit: "месец",
    notes: ["Графикът и таксата се обявяват до 30 септември."],
    registrationWindow: "01 май – 30 август",
    illustration: "arcs",
    status: "очаква потвърждение",
  },
  {
    id: "bg-4",
    subject: "Български език",
    title: "Български език за 4 клас",
    summary: "Правопис, четене с разбиране и съчинение — основите, които се проверяват на изпитите след 4 клас.",
    grades: [4],
    format: "група",
    season: "учебна година",
    codes: [],
    groups: [],
    lessonMinutes: 45,
    price: null,
    priceUnit: "месец",
    notes: ["Графикът и таксата се обявяват до 30 септември."],
    registrationWindow: "01 май – 30 август",
    illustration: "pythagoras-b",
    status: "очаква потвърждение",
  },
];

/** Всички кодове, с които може да се запише ученик (само потвърдени курсове). */
export function enrollableCodes() {
  return COURSES.filter((c) => c.status === "потвърден").flatMap((c) =>
    c.groups.map((g) => ({ code: g.code, course: c, group: g })),
  );
}

export function findByCode(code: string) {
  const norm = code.trim().toUpperCase().replace(/E/g, "Е");
  return enrollableCodes().find((x) => x.code.toUpperCase() === norm);
}

/** Цена за конкретен код (летните групи имат различна такса по клас). */
export function priceForCode(code: string): number | null {
  const hit = findByCode(code);
  if (!hit) return null;
  const { course } = hit;
  if (course.priceByGrade) {
    const m = code.match(/-0?(\d)-/);
    const g = m ? (Number(m[1]) as 2 | 3 | 6) : undefined;
    if (g && course.priceByGrade[g] != null) return course.priceByGrade[g] ?? null;
  }
  return course.price;
}
