import type { PortalUser, Role } from "@/types";

// Ролеви достъп (RBAC) за модул „Дневник“.

export type Permission =
  | "profile:self" // собствен профил на ученик
  | "profile:child" // профил на детето (родител)
  | "grades:write"
  | "attendance:write"
  | "notes:write"
  | "groups:read"
  | "enrollments:read"
  | "enrollments:manage"
  | "reviews:moderate"
  | "waitlist:read";

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  student: ["profile:self"],
  parent: ["profile:child"],
  teacher: ["groups:read", "grades:write", "attendance:write", "notes:write"],
  admin: ["groups:read", "enrollments:read", "enrollments:manage", "reviews:moderate", "waitlist:read"],
};

export const ROLE_LABEL: Record<Role, string> = {
  student: "Ученик",
  parent: "Родител",
  teacher: "Преподавател",
  admin: "Администратор",
};

/** Акаунт без статус е вграден демо профил и е активен. */
export function isActive(user: PortalUser | null | undefined): boolean {
  return !!user && (user.status ?? "активен") === "активен";
}

/** Роли, които могат да се регистрират свободно. Администратор — само вход. */
export const SELF_REGISTER_ROLES: Role[] = ["student", "teacher", "parent"];

export function can(user: PortalUser | null | undefined, perm: Permission): boolean {
  if (!user || !isActive(user)) return false;
  return ROLE_PERMISSIONS[user.role].includes(perm);
}

/** Проверява дали потребителят има достъп до данните на конкретен ученик. */
export function canSeeStudent(user: PortalUser | null | undefined, studentId: string, teacherGroupStudentIds: string[] = []): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (user.role === "teacher") return teacherGroupStudentIds.includes(studentId);
  return user.studentId === studentId;
}
