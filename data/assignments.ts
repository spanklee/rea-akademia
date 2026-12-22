import type { Assignment } from "@/types";
import { DEMO_PORTAL, DEMO_TEACHER } from "@/data/demo-portal";

// Демо задачи „За следващия път“. Задачите за целия курс се пазят като отделен запис за всеки ученик
// (общ batchId), за да има всеки собствен статус на предаване.

const COURSE = "math-7-nvo-group";
const group = DEMO_PORTAL.groups.find((g) => g.id === "g-0107");
const students = group?.studentIds ?? [];

const courseHw = students.map<Assignment>((sid, i) => ({
  id: `as-tri-${sid}`,
  batchId: "b-triangles",
  studentId: sid,
  courseId: COURSE,
  groupId: "g-0107",
  dueDate: "2026-12-27",
  topic: "Еднакви триъгълници",
  title: "Домашна: доказателства с признаците за еднаквост",
  instructions:
    "Решете задачи 1–5 от работния лист. За всяка задача: чертеж с отбелязани равни елементи, кой признак ползвате и защо. Предайте на хартия в началото на часа или качете снимка тук.",
  attachments: [
    { id: "a1", kind: "pdf", label: "Работен лист — еднакви триъгълници", file: "zadachi/b-triangles/raboten-list.pdf", sizeBytes: 342_000 },
    { id: "a2", kind: "note", label: "Подсказка", text: "Започнете с изброяване на дадените — кои страни и ъгли са равни." },
  ],
  scope: "course",
  status: i === 1 ? "submitted" : "assigned",
  createdAt: "2026-12-20T12:40:00.000Z",
  createdBy: DEMO_TEACHER,
  ...(i === 1 ? { submittedAt: "2026-12-21T17:05:00.000Z", submission: { fileName: "domashna-triagalnici.jpg", sizeBytes: 1_480_000 } } : {}),
}));

export const DEMO_ASSIGNMENTS: Assignment[] = [
  {
    id: "as-iva-ineq",
    batchId: "b-iva-ineq",
    studentId: "s-iva",
    courseId: COURSE,
    groupId: "g-0107",
    dueDate: "2026-12-20",
    topic: "Неравенства",
    title: "Индивидуално: довърши неравенствата от 6 дек",
    instructions: "Задачи 4–6 от работния лист за неравенства. Отбележи всеки отговор на числова ос.",
    attachments: [{ id: "a1", kind: "note", label: "Напомняне", text: "При деление на отрицателно число обръщаш знака." }],
    scope: "individual",
    status: "assigned",
    createdAt: "2026-12-06T12:30:00.000Z",
    createdBy: DEMO_TEACHER,
  },
  {
    id: "as-iva-units",
    batchId: "b-iva-units",
    studentId: "s-iva",
    courseId: COURSE,
    groupId: "g-0107",
    dueDate: "2026-12-27",
    topic: "Текстови задачи — движение",
    title: "Индивидуално: минути → часове",
    instructions: "5 задачи за превръщане на минути в часове. На всяка задача първо запиши данните и формулата, после сметката. Отговорът — с мерна единица.",
    attachments: [{ id: "a1", kind: "pdf", label: "5 задачи за скорост и време", file: "zadachi/b-iva-units/zadachi.pdf", sizeBytes: 128_000 }],
    scope: "individual",
    status: "assigned",
    createdAt: "2026-12-13T12:30:00.000Z",
    createdBy: DEMO_TEACHER,
  },
  ...courseHw,
  {
    id: "as-iva-abs",
    batchId: "b-abs",
    studentId: "s-iva",
    courseId: COURSE,
    groupId: "g-0107",
    dueDate: "2026-12-06",
    topic: "Уравнения с модули",
    title: "Домашна: уравнения с модули",
    instructions: "Задачи 3, 5 и 8 от сборника, стр. 54.",
    attachments: [],
    scope: "course",
    status: "reviewed",
    createdAt: "2026-11-29T12:30:00.000Z",
    createdBy: DEMO_TEACHER,
    submittedAt: "2026-12-05T18:20:00.000Z",
    submission: { fileName: "moduli.pdf", sizeBytes: 640_000 },
    teacherComment: "Вярно решени. В зад. 8 провери случая с отрицателна дясна страна.",
  },
];
