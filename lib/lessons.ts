import { COURSES } from "@/data/courses";
import { LESSONS } from "@/data/lessons";
import { isActive } from "@/lib/auth";
import { lookupCode } from "@/lib/catalog";
import type { Lesson, LessonStatus, MaterialKind, PortalData, PortalUser } from "@/types";

// Архив на уроците — достъп и подбор.
// Правило: урок и материалите му са видими САМО за ученици/родители, записани в точно този courseId,
// за преподавателя на група от курса и за администратора.

/** courseId на група от дневника — чрез кода ѝ в каталога (единен източник). */
export function courseIdForGroupCode(code: string): string | undefined {
  return lookupCode(code)?.courseId;
}

/** Всички courseId, в които е записан даден ученик. */
export function courseIdsForStudent(portal: PortalData, studentId: string): string[] {
  const groups = portal.groups.filter((g) => g.studentIds.includes(studentId));
  return Array.from(new Set(groups.map((g) => courseIdForGroupCode(g.courseCode)).filter((x): x is string => !!x)));
}

/** Кодове на групите на ученика (за подреждане на „неговите“ уроци първи). */
export function groupCodesForStudent(portal: PortalData, studentId: string): string[] {
  return portal.groups.filter((g) => g.studentIds.includes(studentId)).map((g) => g.courseCode);
}

/** courseId на групите, които води преподавателят. */
export function courseIdsForTeacher(portal: PortalData, user: PortalUser): string[] {
  const groups = portal.groups.filter((g) => user.groupIds?.includes(g.id));
  return Array.from(new Set(groups.map((g) => courseIdForGroupCode(g.courseCode)).filter((x): x is string => !!x)));
}

/**
 * Може ли потребителят да вижда уроците (и материалите) на курса.
 * Неактивни акаунти (напр. учител, чакащ одобрение) нямат достъп.
 */
export function canAccessCourseLessons(user: PortalUser | null | undefined, courseId: string, portal: PortalData): boolean {
  if (!user || !isActive(user)) return false;
  if (user.role === "admin") return true;
  if (user.role === "teacher") return courseIdsForTeacher(portal, user).includes(courseId);
  if (!user.studentId) return false;
  return courseIdsForStudent(portal, user.studentId).includes(courseId);
}

/** Уроците на курс, най-новите отгоре. Без проверка на достъпа — викайте след canAccessCourseLessons. */
export function lessonsForCourse(courseId: string, groupCodes?: string[]): Lesson[] {
  return LESSONS.filter((l) => l.courseId === courseId && (!groupCodes?.length || !l.groupCode || groupCodes.includes(l.groupCode))).sort(
    (a, b) => (b.date + b.startTime).localeCompare(a.date + a.startTime),
  );
}

/** Брой уроци в архива на курса — безопасна, публична информация (без заглавия). */
export function lessonCount(courseId: string): number {
  return LESSONS.filter((l) => l.courseId === courseId).length;
}

/** Курсове с архив, които потребителят НЕ може да отвори — за заключените карти. */
export function lockedCourses(user: PortalUser, portal: PortalData): { courseId: string; title: string; count: number }[] {
  const ids = Array.from(new Set(LESSONS.map((l) => l.courseId)));
  return ids
    .filter((id) => !canAccessCourseLessons(user, id, portal))
    .map((id) => ({ courseId: id, title: COURSES.find((c) => c.id === id)?.title ?? "Курс", count: lessonCount(id) }));
}

export function courseTitle(courseId: string): string {
  return COURSES.find((c) => c.id === courseId)?.title ?? "Курс";
}

export const LESSON_STATUS: Record<LessonStatus, { label: string; tone: "danger" | "amber" | "ok" }> = {
  live: { label: "На живо", tone: "danger" },
  processing: { label: "Обработва се запис", tone: "amber" },
  ready: { label: "Наличен запис", tone: "ok" },
};

export const MATERIAL_KIND: Record<MaterialKind, { label: string; order: number }> = {
  board: { label: "Записки от дъската", order: 0 },
  worksheet: { label: "Работен лист (PDF)", order: 1 },
  homework: { label: "Домашна работа", order: 2 },
};
