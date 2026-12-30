import { isActive } from "@/lib/auth";
import { courseIdForGroupCode } from "@/lib/lessons";
import type { Assignment, AssignmentStatus, PortalData, PortalGroup, PortalUser } from "@/types";

// Задачи „За следващия път“ — достъп и подбор.
// Списъкът на ученик е видим САМО за: самия ученик, родителя/настойника му,
// преподавател на група, в която е ученикът, и администратора.

export function canAccessStudentAssignments(user: PortalUser | null | undefined, studentId: string, portal: PortalData): boolean {
  if (!user || !isActive(user)) return false;
  if (user.role === "admin") return true;
  if (user.role === "student" || user.role === "parent") return user.studentId === studentId;
  if (user.role === "teacher") return portal.groups.some((g) => user.groupIds?.includes(g.id) && g.studentIds.includes(studentId));
  return false;
}

/** Отговор с насока на „Заседнах тук“ и преглед — преподавателят на групата или администраторът. */
export function canReview(user: PortalUser | null | undefined, a: Assignment, portal: PortalData): boolean {
  if (!user || !isActive(user)) return false;
  if (user.role === "admin") return true;
  return user.role === "teacher" && !!user.groupIds?.includes(a.groupId) && portal.groups.some((g) => g.id === a.groupId);
}

/** Само ученикът предава; родителят вижда, без да променя. */
export function canSubmit(user: PortalUser | null | undefined, a: Assignment): boolean {
  return !!user && isActive(user) && user.role === "student" && user.studentId === a.studentId && (a.status === "assigned" || a.status === "stuck");
}

export function canAssignToGroup(user: PortalUser | null | undefined, group: PortalGroup): boolean {
  return !!user && isActive(user) && (user.role === "admin" || (user.role === "teacher" && !!user.groupIds?.includes(group.id)));
}

/** courseId за група — от каталога; за групи без курс в каталога — „group:<id>“. */
export function courseIdForGroup(group: PortalGroup): string {
  return courseIdForGroupCode(group.courseCode) ?? `group:${group.id}`;
}

/** Задачите на ученик след проверка на достъпа; предстоящите — по краен срок, останалите — най-новите отгоре. */
export function assignmentsForStudent(all: Assignment[], user: PortalUser | null | undefined, studentId: string, portal: PortalData) {
  if (!canAccessStudentAssignments(user, studentId, portal)) return { open: [] as Assignment[], done: [] as Assignment[] };
  const mine = all.filter((a) => a.studentId === studentId);
  return {
    open: mine.filter((a) => isOpen(a)).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    done: mine.filter((a) => !isOpen(a)).sort((a, b) => b.dueDate.localeCompare(a.dueDate)),
  };
}

/** Отворена = предстои или „Заседнах тук“ (чака насока). */
export function isOpen(a: Assignment): boolean {
  return a.status === "assigned" || a.status === "stuck";
}

/** Просрочена само ако още е „Предстои“ — „Заседнах тук“ не се брои за провал. */
export function isOverdue(a: Assignment, today: string): boolean {
  return a.status === "assigned" && daysUntil(a.dueDate, today) < 0;
}

/** Дни до крайния срок (отрицателно = просрочено), по местна дата. */
export function daysUntil(due: string, today: string): number {
  const [y1, m1, d1] = due.split("-").map(Number);
  const [y2, m2, d2] = today.split("-").map(Number);
  return Math.round((Date.UTC(y1!, m1! - 1, d1!) - Date.UTC(y2!, m2! - 1, d2!)) / 86_400_000);
}

export function dueLabel(days: number): string {
  if (days < 0) return `просрочено с ${-days} ${-days === 1 ? "ден" : "дни"}`;
  if (days === 0) return "днес";
  if (days === 1) return "утре";
  return `след ${days} дни`;
}

export const ASSIGNMENT_STATUS: Record<AssignmentStatus, { label: string; tone: "amber" | "violet" | "ok" | "gray" }> = {
  assigned: { label: "Предстои", tone: "amber" },
  stuck: { label: "Заседнах · чака насока", tone: "gray" },
  submitted: { label: "Предадено", tone: "violet" },
  reviewed: { label: "Прегледано", tone: "ok" },
};
