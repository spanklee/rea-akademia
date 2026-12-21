"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from "react";
import { DEMO_PENDING_REVIEWS, DEMO_PORTAL, DEMO_USERS } from "@/data/demo-portal";
import { load, save, remove } from "@/lib/persist";
import type {
  AttendanceMark,
  DocKind,
  DocStatus,
  EnrollmentRequest,
  EnrollmentStatus,
  PaymentStatus,
  GradeRecord,
  PortalData,
  PortalUser,
  PublicReview,
  ReviewStatus,
  TeacherNote,
  WaitlistEntry,
} from "@/types";

// Общо състояние на приложението (mock бекенд).
// Съхранява се в localStorage и се синхронизира между отворени табове,
// така че заявка, подадена в сайта, се появява веднага в администраторския изглед.

export interface AppState {
  enrollments: EnrollmentRequest[];
  waitlist: WaitlistEntry[];
  reviews: PublicReview[];
  portal: PortalData;
  sessionUserId: string | null;
}

const KEY = "state";

const INITIAL: AppState = {
  enrollments: [],
  waitlist: [],
  reviews: DEMO_PENDING_REVIEWS,
  portal: DEMO_PORTAL,
  sessionUserId: null,
};

type Action =
  | { type: "hydrate"; state: AppState }
  | { type: "enroll"; request: EnrollmentRequest }
  | { type: "enrollmentStatus"; id: string; status: EnrollmentStatus; note?: string }
  | { type: "docStatus"; id: string; kind: DocKind; status: DocStatus }
  | { type: "payment"; id: string; status: PaymentStatus; mock?: boolean; sessionId?: string }
  | { type: "waitlist"; entry: WaitlistEntry }
  | { type: "review"; review: PublicReview }
  | { type: "reviewStatus"; id: string; status: ReviewStatus }
  | { type: "login"; userId: string }
  | { type: "logout" }
  | { type: "grade"; record: GradeRecord }
  | { type: "attendance"; studentId: string; groupId: string; date: string; mark: AttendanceMark }
  | { type: "note"; note: TeacherNote }
  | { type: "reset" };

/** Допълва записи от по-стари версии (преди полетата за плащане). */
function migrate(st: AppState): AppState {
  return {
    ...st,
    enrollments: st.enrollments.map((e) => ({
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
    case "login":
      return { ...s, sessionUserId: a.userId };
    case "logout":
      return { ...s, sessionUserId: null };
    case "grade":
      return { ...s, portal: { ...s.portal, grades: [a.record, ...s.portal.grades] } };
    case "attendance": {
      const id = `a-${a.studentId}-${a.date}-${a.groupId}`;
      const rest = s.portal.attendance.filter(
        (r) => !(r.studentId === a.studentId && r.date === a.date && r.groupId === a.groupId),
      );
      return {
        ...s,
        portal: { ...s.portal, attendance: [...rest, { id, studentId: a.studentId, groupId: a.groupId, date: a.date, mark: a.mark }] },
      };
    }
    case "note":
      return { ...s, portal: { ...s.portal, notes: [a.note, ...s.portal.notes] } };
    case "reset":
      return { ...INITIAL, sessionUserId: s.sessionUserId };
  }
}

interface Ctx {
  state: AppState;
  ready: boolean;
  dispatch: (a: Action) => void;
  user: PortalUser | null;
}

const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, rawDispatch] = useReducer(reducer, INITIAL);
  const ready = useRef(false);
  const [, force] = useReducer((x: number) => x + 1, 0);

  // Зареждане от localStorage след монтиране (статичният HTML се рендира без него).
  useEffect(() => {
    const saved = load<AppState | null>(KEY, null);
    if (saved && saved.portal && Array.isArray(saved.enrollments)) rawDispatch({ type: "hydrate", state: saved });
    ready.current = true;
    force();
    const onStorage = (e: StorageEvent) => {
      if (e.key && e.key.endsWith(KEY) && e.newValue) {
        try {
          rawDispatch({ type: "hydrate", state: JSON.parse(e.newValue) as AppState });
        } catch {
          /* пропускаме повредени данни */
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (ready.current) save(KEY, state);
  }, [state]);

  const dispatch = useCallback((a: Action) => {
    if (a.type === "reset") remove(KEY);
    rawDispatch(a);
  }, []);

  const user = useMemo(() => DEMO_USERS.find((u) => u.id === state.sessionUserId) ?? null, [state.sessionUserId]);

  return <StoreCtx.Provider value={{ state, dispatch, user, ready: ready.current }}>{children}</StoreCtx.Provider>;
}

export function useStore(): Ctx {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore трябва да е в StoreProvider");
  return c;
}
