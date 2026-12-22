// Общи типове за сайта и модул „Дневник“.

export type Grade = 2 | 3 | 4 | 6 | 7;
export type Subject = "Математика" | "Български език";
export type CourseFormat = "група" | "индивидуално";
export type CourseSeason = "учебна година" | "лято";

/** Статус на данните: „потвърден“ — от официалния материал; „очаква потвърждение“ — график/такса предстоят. */
export type DataStatus = "потвърден" | "очаква потвърждение";

export interface Session {
  day: "Понеделник" | "Вторник" | "Сряда" | "Четвъртък" | "Петък" | "Събота" | "Неделя";
  from: string; // „09:00“
  to: string;
}

export interface CourseGroup {
  code: string;
  label: string;
  teacher?: string;
  sessions: Session[];
  /** Такса за тази група, когато се различава от таксата на курса (напр. летните групи по клас). */
  price?: number;
}

export interface Course {
  id: string;
  subject: Subject;
  title: string;
  summary: string;
  grades: Grade[];
  format: CourseFormat;
  season: CourseSeason;
  /** Основен код за записване (при индивидуални) или код на първа група. */
  codes: string[];
  groups: CourseGroup[];
  period?: string;
  lessonMinutes: number;
  /** Базова такса във валутата от ACADEMY.currency; null = предстои обявяване. Групите могат да я заменят с group.price. */
  price: number | null;
  priceUnit: "месец" | "урок" | "изпит";
  notes: string[];
  registrationWindow: string;
  illustration: IllustrationName;
  status: DataStatus;
}

export type IllustrationName =
  | "angle"
  | "half-circles"
  | "pencil-ellipse"
  | "summer-arcs"
  | "cross-circles"
  | "sine-wave"
  | "arcs"
  | "nested-circles"
  | "pythagoras-a"
  | "pythagoras-b"
  | "spiral"
  | "arrow-up";

export interface MockExam {
  code: string;
  grade: 4 | 7;
  title: string;
  month: string;
  durationLabel: string;
}

export interface ExamFormat {
  grade: 4 | 7;
  modules: { name: string; minutes: number; points?: number; description: string[] }[];
  maxPoints: number;
  rules: string[];
}

export interface ExamPackage {
  count: number;
  price: number;
}

export interface FutureSubject {
  id: string;
  title: string;
  pitch: string;
  topics: string[];
  illustration: IllustrationName;
}

export interface FaqItem {
  q: string;
  a: string[];
}

// ——— Записване ———

export type DocKind = "заявление" | "декларация" | "платежно";
export type DocStatus = "липсва" | "получен" | "одобрен" | "отказан";
export type EnrollmentStatus = "нова" | "в проверка" | "одобрена" | "отказана";
export type PaymentMethod = "bank" | "card";
export type PaymentStatus = "очаква" | "платено" | "в_проверка";

export interface UploadedDoc {
  kind: DocKind;
  fileName: string;
  size: number;
  storagePath: string;
  status: DocStatus;
}

export interface EnrollmentRequest {
  id: string;
  createdAt: string; // ISO
  courseCode: string;
  courseTitle: string;
  studentName: string;
  studentGrade: Grade;
  parentName: string;
  email: string;
  phone: string;
  amount: number | null;
  /** Брой изпити в пакета (само за пробни изпити). */
  examPack?: number;
  paymentReference: string;
  gdprConsent: boolean;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  /** true, когато плащането е симулирано (статичен преглед или неконфигуриран сървър). */
  paymentMock?: boolean;
  /** Идентификатор на Stripe Checkout сесията (само при реално картово плащане). */
  checkoutSessionId?: string;
  docs: UploadedDoc[];
  status: EnrollmentStatus;
  adminNote?: string;
}

export interface WaitlistEntry {
  id: string;
  createdAt: string;
  subjectId: string;
  name: string;
  email: string;
  grade?: Grade;
}

export type ReviewStatus = "чака" | "публикуван" | "отхвърлен";

export interface PublicReview {
  id: string;
  createdAt: string;
  author: string;
  relation: "родител" | "ученик";
  course: string;
  text: string;
  rating: 1 | 2 | 3 | 4 | 5;
  status: ReviewStatus;
  isTest?: boolean;
}

// ——— Дневник ———

export type Role = "student" | "parent" | "teacher" | "admin";

export type AccountStatus = "активен" | "чака одобрение" | "отказан";

export interface PortalUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** Липсва при вградените демо профили (те са активни). */
  status?: AccountStatus;
  /** true за акаунти, създадени чрез формата „Регистрация“ (пазят се в localStorage). */
  registered?: boolean;
  createdAt?: string;
  /** Предмет на преподавателя (при регистрация като учител). */
  subject?: Subject;
  /** За ученик — собственото id; за родител — id на детето. */
  studentId?: string;
  groupIds?: string[];
}

export interface PortalGroup {
  id: string;
  name: string;
  courseCode: string;
  subject: Subject;
  grade: Grade;
  sessions: Session[];
  studentIds: string[];
}

export interface Student {
  id: string;
  name: string;
  grade: Grade;
  groupIds: string[];
}

export type AttendanceMark = "присъства" | "отсъства" | "закъснява" | "извинен";

export interface AttendanceRecord {
  id: string;
  studentId: string;
  groupId: string;
  date: string; // YYYY-MM-DD
  mark: AttendanceMark;
}

export interface GradeRecord {
  id: string;
  studentId: string;
  groupId: string;
  date: string;
  value: 2 | 3 | 4 | 5 | 6;
  topic: string;
  kind: "текуща" | "контролна" | "домашна";
  teacher: string;
}

export interface ExamResult {
  id: string;
  studentId: string;
  examCode: string;
  date: string;
  points: number;
  maxPoints: number;
  breakdown: { label: string; points: number; max: number }[];
}

export interface TeacherNote {
  id: string;
  studentId: string;
  groupId: string;
  date: string;
  teacher: string;
  review: string;
  recommendation: string;
}

export interface PortalData {
  groups: PortalGroup[];
  students: Student[];
  attendance: AttendanceRecord[];
  grades: GradeRecord[];
  examResults: ExamResult[];
  notes: TeacherNote[];
}
