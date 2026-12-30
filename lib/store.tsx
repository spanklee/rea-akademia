"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from "react";
import { DEMO_ASSIGNMENTS } from "@/data/assignments";
import { DEMO_PENDING_REVIEWS, DEMO_PORTAL, DEMO_USERS } from "@/data/demo-portal";
import { uid } from "@/lib/format";
import { ASSIGNMENT_STATUS } from "@/lib/assignments";
import { load, remove, save } from "@/lib/persist";
import type {
  AccountStatus,
  Assignment,
  AssignmentStatus,
  AttendanceMark,
  AuditEntry,
  ErrorTag,
  DocKind,
  DocStatus,
  EnrollmentRequest,
  EnrollmentStatus,
  GradeRecord,
  PaymentStatus,
  PortalData,
  PortalUser,
  PublicReview,
  ReviewStatus,
  Student,
  TeacherNote,
  WaitlistEntry,
} from "@/types";

// Общо състояние на приложението (mock бекенд).
// Съхранява се в localStorage и се синхронизира между отворени табове,
// така че заявка, подадена в сайта, се появява веднага в администраторския изглед.
//
// Регистрираните демо акаунти пазят само метаданни (име, имейл, роля, статус) —
// пароли не се записват никъде.

export interface AppState {
  enrollments: EnrollmentRequest[];
  waitlist: WaitlistEntry[];
  reviews: PublicReview[];
  portal: PortalData;
  accounts: PortalUser[];
  assignments: Assignment[];
  /** Одит списък (демо): кой и кога е променил статус на задача/заявка. Най-новите отгоре, до 200 записа. */
  audit: AuditEntry[];
  /** Версия на демо данните — при по-нова версия липсващите демо задачи се добавят към запазеното състояние. */
  demoVersion?: number;
  sessionUserId: string | null;
}

const DEMO_VERSION = 2;
const AUDIT_MAX = 200;

const KEY = "state";

const INITIAL: AppState = {
  enrollments: [],
  waitlist: [],
  reviews: DEMO_PENDING_REVIEWS,
  portal: DEMO_PORTAL,
  accounts: [],
  assignments: DEMO_ASSIGNMENTS,
  audit: [],
  demoVersion: DEMO_VERSION,
  sessionUserId: null,
};

export type Action =
  | { type: "hydrate"; state: AppState }
  | { type: "enroll"; request: EnrollmentRequest }
  | { type: "enrollmentStatus"; id: string; status: EnrollmentStatus; note?: string }
  | { type: "docStatus"; id: string; kind: DocKind; status: DocStatus }
  | { type: "payment"; id: string; status: PaymentStatus; mock?: boolean; sessionId?: string }
  | { type: "waitlist"; entry: WaitlistEntry }
  | { type: "review"; review: PublicReview }
  | { type: "reviewStatus"; id: string; status: ReviewStatus }
  | { type: "register"; account: PortalUser; student?: Student; login: boolean }
  | { type: "accountStatus"; id: string; status: AccountStatus; groupIds?: string[] }
  | { type: "assign"; items: Assignment[] }
  | {
      type: "assignmentStatus";
      id: string;
      status: AssignmentStatus;
      submission?: Assignment["submission"];
      teacherComment?: string;
      errorTags?: ErrorTag[];
      stuckNote?: string;
      guidance?: string;
    }
  | { type: "login"; userId: string }
  | { type: "logout" }
  | { type: "grade"; record: GradeRecord }
  | { type: "attendance"; studentId: string; groupId: string; date: string; mark: AttendanceMark }
  | { type: "note"; note: TeacherNote }
  | { type: "reset" };

/** Допълва записи от по-стари версии (преди плащанията и акаунтите). */
function migrate(st: AppState): AppState {
  let assignments = Array.isArray(st.assignments) ? st.assignments : DEMO_ASSIGNMENTS;
  if ((st.demoVersion ?? 1) < DEMO_VERSION) {
    // Нови демо задачи (напр. прегледани с тагове за „Карта на грешките“) — без да се губят локалните промени.
    const have = new Set(assignments.map((x) => x.id));
    assignments = [...assignments, ...DEMO_ASSIGNMENTS.filter((x) => !have.has(x.id))];
  }
  return {
    ...INITIAL,
    ...st,
    demoVersion: DEMO_VERSION,
    audit: Array.isArray(st.audit) ? st.audit : [],
    accounts: Array.isArray(st.accounts) ? st.accounts : [],
    assignments,
    enrollments: (st.enrollments ?? []).map((e) => ({
      ...e,
      paymentMethod: e.paymentMethod ?? "bank",
      paymentStatus: e.paymentStatus ?? "в_проверка",
    })),
  };
}

function reducer(s: AppState, a: Action): AppState {
  switch (a.type) {
    case "hydrate":
      return migrate(a.state);
    case "enroll":
      return { ...s, enrollments: [a.request, ...s.enrollments] };
    case "enrollmentStatus":
      return {
        ...s,
        enrollments: s.enrollments.map((e) => (e.id === a.id ? { ...e, status: a.status, adminNote: a.note ?? e.adminNote } : e)),
      };
    case "docStatus":
      return {
        ...s,
        enrollments: s.enrollments.map((e) =>
          e.id === a.id ? { ...e, docs: e.docs.map((d) => (d.kind === a.kind ? { ...d, status: a.status } : d)) } : e,
        ),
      };
    case "payment":
      return {
        ...s,
        enrollments: s.enrollments.map((e) =>
          e.id === a.id
            ? { ...e, paymentStatus: a.status, paymentMock: a.mock ?? e.paymentMock, checkoutSessionId: a.sessionId ?? e.checkoutSessionId }
            : e,
        ),
      };
    case "waitlist":
      return { ...s, waitlist: [a.entry, ...s.waitlist] };
    case "review":
      return { ...s, reviews: [a.review, ...s.reviews] };
    case "reviewStatus":
      return { ...s, reviews: s.reviews.map((r) => (r.id === a.id ? { ...r, status: a.status } : r)) };
    case "register":
      return {
        ...s,
        accounts: [...s.accounts, a.account],
        portal: a.student ? { ...s.portal, students: [...s.portal.students, a.student] } : s.portal,
        sessionUserId: a.login ? a.account.id : s.sessionUserId,
      };
    case "accountStatus":
      return {
        ...s,
        accounts: s.accounts.map((u) => (u.id === a.id ? { ...u, status: a.status, groupIds: a.groupIds ?? u.groupIds } : u)),
      };
    case "assign":
      return { ...s, assignments: [...a.items, ...s.assignments] };
    case "assignmentStatus":
      return {
        ...s,
        assignments: s.assignments.map((x) =>
          x.id === a.id
            ? {
                ...x,
                status: a.status,
                submission: a.submission ?? x.submission,
                submittedAt: a.status === "submitted" ? new Date().toISOString() : x.submittedAt,
                teacherComment: a.teacherComment ?? x.teacherComment,
                ...(a.status === "reviewed" ? { reviewedAt: new Date().toISOString(), errorTags: a.errorTags ?? x.errorTags } : {}),
                ...(a.status === "stuck" ? { stuckNote: a.stuckNote ?? x.stuckNote, stuckAt: new Date().toISOString() } : {}),
                ...(a.guidance ? { guidance: a.guidance, guidanceAt: new Date().toISOString() } : {}),
              }
            : x,
        ),
      };
    case "login":
      return { ...s, sessionUserId: a.userId };
    case "logout":
      return { ...s, sessionUserId: null };
    case "grade":
      return { ...s, portal: { ...s.portal, grades: [a.record, ...s.portal.grades] } };
    case "attendance": {
      const id = `a-${a.studentId}-${a.date}-${a.groupId}`;
      const rest = s.portal.attendance.filter((r) => !(r.studentId === a.studentId && r.date === a.date && r.groupId === a.groupId));
      return {
        ...s,
        portal: { ...s.portal, attendance: [...rest, { id, studentId: a.studentId, groupId: a.groupId, date: a.date, mark: a.mark }] },
      };
    }
    case "note":
      return { ...s, portal: { ...s.portal, notes: [a.note, ...s.portal.notes] } };
    case "reset": {
      // Регистрираните акаунти също се изтриват; сесията остава само за вграден демо профил.
      const keep = DEMO_USERS.some((u) => u.id === s.sessionUserId) ? s.sessionUserId : null;
      return { ...INITIAL, sessionUserId: keep };
    }
  }
}

// ——— Одит ———

function actorOf(s: AppState): { actor: string; role?: AuditEntry["role"] } {
  const u = [...DEMO_USERS, ...s.accounts].find((x) => x.id === s.sessionUserId);
  return u ? { actor: u.name, role: u.role } : { actor: "Посетител на сайта", role: "система" };
}

/** Описание на действие за одит списъка; null = не се записва (напр. вход, оценки). */
function describe(prev: AppState, a: Action): Omit<AuditEntry, "id" | "at" | "actor" | "role"> | null {
  switch (a.type) {
    case "assignmentStatus": {
      const x = prev.assignments.find((i) => i.id === a.id);
      if (!x) return null;
      const who = prev.portal.students.find((st) => st.id === x.studentId)?.name;
      const extra = a.errorTags?.length ? ` · тагове: ${a.errorTags.length}` : a.guidance ? " · с насока" : "";
      return { kind: "assignment", action: `Задача → ${ASSIGNMENT_STATUS[a.status].label}${extra}`, target: `${x.title}${who ? ` (${who})` : ""}` };
    }
    case "assign":
      return a.items.length ? { kind: "assignment", action: `Нова задача · ${a.items.length} ${a.items.length === 1 ? "ученик" : "ученици"}`, target: a.items[0]!.title } : null;
    case "enroll":
      return { kind: "enrollment", action: "Нова заявка за записване", target: `${a.request.studentName} · ${a.request.courseTitle}` };
    case "enrollmentStatus": {
      const e = prev.enrollments.find((i) => i.id === a.id);
      return e ? { kind: "enrollment", action: `Заявка → ${a.status}`, target: `${e.studentName} · ${e.courseTitle}` } : null;
    }
    case "docStatus": {
      const e = prev.enrollments.find((i) => i.id === a.id);
      return e ? { kind: "document", action: `Документ „${a.kind}“ → ${a.status}`, target: e.studentName } : null;
    }
    case "payment": {
      const e = prev.enrollments.find((i) => i.id === a.id);
      return e ? { kind: "payment", action: `Плащане → ${a.status.replace("_", " ")}${a.mock ? " (демо)" : ""}`, target: `${e.studentName} · ${e.courseTitle}` } : null;
    }
    case "accountStatus": {
      const u = prev.accounts.find((i) => i.id === a.id);
      return u ? { kind: "account", action: `Профил → ${a.status}`, target: u.name } : null;
    }
    case "reviewStatus": {
      const r = prev.reviews.find((i) => i.id === a.id);
      return r ? { kind: "review", action: `Отзив → ${a.status}`, target: r.author } : null;
    }
    default:
      return null;
  }
}

function auditedReducer(s: AppState, a: Action): AppState {
  const next = reducer(s, a);
  if (next === s) return next;
  const d = describe(s, a);
  if (!d) return next;
  const entry: AuditEntry = { id: uid("au"), at: new Date().toISOString(), ...actorOf(s), ...d };
  return { ...next, audit: [entry, ...next.audit].slice(0, AUDIT_MAX) };
}

interface Ctx {
  state: AppState;
  /** true, след като състоянието е заредено от localStorage. Преди това UI показва неутрално зареждане. */
  hydrated: boolean;
  /** Синоним на hydrated (запазен за обратна съвместимост). */
  ready: boolean;
  dispatch: (a: Action) => void;
  user: PortalUser | null;
  users: PortalUser[];
}

const StoreCtx = createContext<Ctx | null>(null);

interface Root {
  app: AppState;
  hydrated: boolean;
}

/** Обвивка: „hydrate“ зарежда данните и отбелязва hydrated в едно обновяване. */
function rootReducer(r: Root, a: Action): Root {
  if (a.type === "hydrate") return { app: reducer(r.app, a), hydrated: true };
  return { ...r, app: auditedReducer(r.app, a) };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [root, rawDispatch] = useReducer(rootReducer, { app: INITIAL, hydrated: false });
  const { app: state, hydrated } = root;

  // Синхронизация с външна система (localStorage) след монтиране — статичният HTML се рендира без нея.
  useEffect(() => {
    const saved = load<AppState | null>(KEY, null);
    rawDispatch({ type: "hydrate", state: saved && saved.portal && Array.isArray(saved.enrollments) ? saved : INITIAL });

    const onStorage = (e: StorageEvent) => {
      if (!e.key || !e.key.endsWith(KEY)) return;
      if (!e.newValue) {
        rawDispatch({ type: "hydrate", state: INITIAL });
        return;
      }
      try {
        rawDispatch({ type: "hydrate", state: JSON.parse(e.newValue) as AppState });
      } catch {
        /* пропускаме повредени данни */
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Записваме само след зареждането — иначе началното състояние би изтрило запазеното.
  useEffect(() => {
    if (hydrated) save(KEY, state);
  }, [state, hydrated]);

  const dispatch = useCallback((a: Action) => {
    if (a.type === "reset") remove(KEY);
    rawDispatch(a);
  }, []);

  const users = useMemo(() => [...DEMO_USERS, ...state.accounts], [state.accounts]);
  const user = useMemo(() => users.find((u) => u.id === state.sessionUserId) ?? null, [users, state.sessionUserId]);

  const value = useMemo<Ctx>(() => ({ state, hydrated, ready: hydrated, dispatch, user, users }), [state, hydrated, dispatch, user, users]);
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore(): Ctx {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore трябва да е в StoreProvider");
  return c;
}
