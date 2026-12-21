import type {
  AttendanceMark,
  AttendanceRecord,
  ExamResult,
  GradeRecord,
  PortalData,
  PortalUser,
  PublicReview,
  TeacherNote,
} from "@/types";

// Демо данни за модул „Дневник“. Имената на учениците и родителите са измислени
// и служат само за изпробване на функционалността (mock среда).

export const DEMO_TEACHER = "Елена Маринова (демо)";

export const DEMO_USERS: PortalUser[] = [
  { id: "u-student", name: "Ива Стоянова", email: "iva@demo.rea", role: "student", studentId: "s-iva" },
  { id: "u-parent", name: "Мария Стоянова", email: "maria@demo.rea", role: "parent", studentId: "s-iva" },
  { id: "u-teacher", name: DEMO_TEACHER, email: "teacher@demo.rea", role: "teacher", groupIds: ["g-0107", "g-0207", "g-pi4"] },
  { id: "u-admin", name: "Администратор", email: "admin@demo.rea", role: "admin" },
];

const GROUPS: PortalData["groups"] = [
  {
    id: "g-0107",
    name: "7 клас НВО · Група 1",
    courseCode: "01-07",
    subject: "Математика",
    grade: 7,
    sessions: [{ day: "Неделя", from: "09:00", to: "12:30" }],
    studentIds: ["s-iva", "s-kalin", "s-dara", "s-bojan", "s-teodora"],
  },
  {
    id: "g-0207",
    name: "7 клас НВО · Група 2",
    courseCode: "02-07",
    subject: "Математика",
    grade: 7,
    sessions: [{ day: "Неделя", from: "13:00", to: "16:30" }],
    studentIds: ["s-martin", "s-yana", "s-viktor"],
  },
  {
    id: "g-pi4",
    name: "Пробни изпити · 4 клас",
    courseCode: "4-ПИ",
    subject: "Математика",
    grade: 4,
    sessions: [{ day: "Събота", from: "09:00", to: "13:00" }],
    studentIds: ["s-nikola", "s-sia"],
  },
];

const STUDENTS: PortalData["students"] = [
  { id: "s-iva", name: "Ива Стоянова", grade: 7, groupIds: ["g-0107"] },
  { id: "s-kalin", name: "Калин Петков", grade: 7, groupIds: ["g-0107"] },
  { id: "s-dara", name: "Дара Николова", grade: 7, groupIds: ["g-0107"] },
  { id: "s-bojan", name: "Боян Илиев", grade: 7, groupIds: ["g-0107"] },
  { id: "s-teodora", name: "Теодора Велева", grade: 7, groupIds: ["g-0107"] },
  { id: "s-martin", name: "Мартин Христов", grade: 7, groupIds: ["g-0207"] },
  { id: "s-yana", name: "Яна Добрева", grade: 7, groupIds: ["g-0207"] },
  { id: "s-viktor", name: "Виктор Ангелов", grade: 7, groupIds: ["g-0207"] },
  { id: "s-nikola", name: "Никола Стоянов", grade: 4, groupIds: ["g-pi4"] },
  { id: "s-sia", name: "Сия Митева", grade: 4, groupIds: ["g-pi4"] },
];

// Неделите от началото на учебната година до днес (демо).
const SUNDAYS = ["2026-10-04", "2026-10-11", "2026-10-18", "2026-10-25", "2026-11-01", "2026-11-08", "2026-11-15", "2026-11-22", "2026-11-29", "2026-12-06", "2026-12-13", "2026-12-20"];

// Детерминиран псевдо-случаен генератор, за да са демо данните едни и същи при всяко зареждане.
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const TOPICS = [
  "Рационални числа",
  "Цели изрази",
  "Формули за съкратено умножение",
  "Разлагане на множители",
  "Уравнения с модули",
  "Еднакви триъгълници",
  "Равнобедрен триъгълник",
  "Неравенства",
  "Текстови задачи — движение",
  "Вероятности и статистика",
];

function build(): PortalData {
  const r = rng(42);
  const attendance: AttendanceRecord[] = [];
  const grades: GradeRecord[] = [];
  for (const g of GROUPS.filter((x) => x.grade === 7)) {
    for (const s of g.studentIds) {
      SUNDAYS.forEach((date, i) => {
        const x = r();
        const mark: AttendanceMark = x < 0.82 ? "присъства" : x < 0.9 ? "закъснява" : x < 0.95 ? "извинен" : "отсъства";
        attendance.push({ id: `a-${s}-${date}`, studentId: s, groupId: g.id, date, mark });
        if (i % 2 === 1 && mark !== "отсъства" && mark !== "извинен") {
          const v = Math.min(6, Math.max(3, Math.round(3.6 + r() * 2.6))) as GradeRecord["value"];
          grades.push({
            id: `gr-${s}-${date}`,
            studentId: s,
            groupId: g.id,
            date,
            value: v,
            topic: TOPICS[(i + Math.floor(r() * 3)) % TOPICS.length] ?? "Упражнение",
            kind: i % 6 === 5 ? "контролна" : i % 4 === 3 ? "домашна" : "текуща",
            teacher: DEMO_TEACHER,
          });
        }
      });
    }
  }

  const examResults: ExamResult[] = [
    {
      id: "ex-iva-diag",
      studentId: "s-iva",
      examCode: "Входна диагностика",
      date: "2026-10-04",
      points: 58,
      maxPoints: 100,
      breakdown: [
        { label: "Част 1", points: 38, max: 60 },
        { label: "Част 2", points: 20, max: 40 },
      ],
    },
    {
      id: "ex-iva-ctrl",
      studentId: "s-iva",
      examCode: "Междинен тест (НВО формат)",
      date: "2026-12-13",
      points: 71,
      maxPoints: 100,
      breakdown: [
        { label: "Част 1", points: 45, max: 60 },
        { label: "Част 2", points: 26, max: 40 },
      ],
    },
    {
      id: "ex-nikola-1",
      studentId: "s-nikola",
      examCode: "4-1-ПИ-О",
      date: "2026-11-14",
      points: 29,
      maxPoints: 45,
      breakdown: [
        { label: "Модул 1", points: 19, max: 25 },
        { label: "Модул 2", points: 10, max: 20 },
      ],
    },
    {
      id: "ex-nikola-2",
      studentId: "s-nikola",
      examCode: "4-2-ПИ-О",
      date: "2026-12-12",
      points: 34,
      maxPoints: 45,
      breakdown: [
        { label: "Модул 1", points: 21, max: 25 },
        { label: "Модул 2", points: 13, max: 20 },
      ],
    },
  ];

  const notes: TeacherNote[] = [
    {
      id: "n-iva-1",
      studentId: "s-iva",
      groupId: "g-0107",
      date: "2026-11-22",
      teacher: DEMO_TEACHER,
      review: "Работи съсредоточено и задава точни въпроси. В текстовите задачи понякога пропуска да запише отговора с мерни единици.",
      recommendation: "По 3 текстови задачи седмично от сборника; след всяка — проверка на отговора с обратно заместване.",
    },
    {
      id: "n-iva-2",
      studentId: "s-iva",
      groupId: "g-0107",
      date: "2026-12-13",
      teacher: DEMO_TEACHER,
      review: "Ясен напредък в Част 1 на теста. В Част 2 решенията са верни, но обосновката е непълна.",
      recommendation: "При геометричните задачи — винаги чертеж и изписани данни. Да се упражни оформяне на пълно решение.",
    },
  ];

  return { groups: GROUPS, students: STUDENTS, attendance, grades, examResults, notes };
}

export const DEMO_PORTAL: PortalData = build();

/** Тестов запис за проверка на модерацията — не се публикува, докато администратор не го одобри. */
export const DEMO_PENDING_REVIEWS: PublicReview[] = [
  {
    id: "rv-test-1",
    createdAt: "2026-12-18T10:00:00.000Z",
    author: "Тестов потребител",
    relation: "родител",
    course: "01-07",
    text: "Тестов отзив за проверка на модерацията в администраторския панел.",
    rating: 5,
    status: "чака",
    isTest: true,
  },
];
