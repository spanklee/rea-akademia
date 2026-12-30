import { ACADEMY } from "@/data/academy";
import type { Assignment, Lesson, PortalGroup } from "@/types";

// Експорт в календар (.ics, RFC 5545) — уроци и крайни срокове на задачи.
// Само в браузъра: файлът се генерира локално и не напуска устройството.

export interface IcsEvent {
  uid: string;
  title: string;
  description?: string;
  location?: string;
  /** Ден без час (краен срок) — YYYY-MM-DD. */
  date?: string;
  /** Начало/край с час, местно време София — „YYYY-MM-DDTHH:MM“. */
  start?: string;
  end?: string;
  /** Седмично повторение (за графика на група). */
  weekly?: boolean;
  /** Напомняне X минути преди началото. */
  alarmMin?: number;
}

const TZ = "Europe/Sofia";
const BYDAY: Record<string, string> = { Понеделник: "MO", Вторник: "TU", Сряда: "WE", Четвъртък: "TH", Петък: "FR", Събота: "SA", Неделя: "SU" };
const DAY_INDEX: Record<string, number> = { Неделя: 0, Понеделник: 1, Вторник: 2, Сряда: 3, Четвъртък: 4, Петък: 5, Събота: 6 };

/** Екраниране на текст по RFC 5545 (\\, ;, , и нов ред). */
export function icsEscape(t: string): string {
  return t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Пренасяне на редове над 75 октета (UTF-8), както изисква стандартът. */
function fold(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (enc.encode(cur + ch).length > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = ch;
    } else cur += ch;
  }
  out.push(cur);
  return out.join("\r\n ");
}

const local = (v: string) => v.replace(/[-:]/g, "") + "00"; // 2026-12-27T09:00 → 20261227T090000
const dateOnly = (v: string) => v.replace(/-/g, "");
function nextDay(d: string): string {
  const [y, m, dd] = d.split("-").map(Number);
  const x = new Date(Date.UTC(y!, m! - 1, dd! + 1));
  return x.toISOString().slice(0, 10);
}

const VTIMEZONE = [
  "BEGIN:VTIMEZONE",
  `TZID:${TZ}`,
  "BEGIN:STANDARD",
  "DTSTART:19701025T040000",
  "TZOFFSETFROM:+0300",
  "TZOFFSETTO:+0200",
  "TZNAME:EET",
  "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
  "END:STANDARD",
  "BEGIN:DAYLIGHT",
  "DTSTART:19700329T030000",
  "TZOFFSETFROM:+0200",
  "TZOFFSETTO:+0300",
  "TZNAME:EEST",
  "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
  "END:DAYLIGHT",
  "END:VTIMEZONE",
];

export function buildIcs(events: IcsEvent[], calName = `${ACADEMY.brand} — Дневник`): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rea Academy//Dnevnik//BG", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:${icsEscape(calName)}`, `X-WR-TIMEZONE:${TZ}`, ...VTIMEZONE];
  for (const e of events) {
    lines.push("BEGIN:VEVENT", `UID:${e.uid}@rea-academy`, `DTSTAMP:${stamp}`, `SUMMARY:${icsEscape(e.title)}`);
    if (e.date) lines.push(`DTSTART;VALUE=DATE:${dateOnly(e.date)}`, `DTEND;VALUE=DATE:${dateOnly(nextDay(e.date))}`);
    else if (e.start) {
      lines.push(`DTSTART;TZID=${TZ}:${local(e.start)}`);
      if (e.end) lines.push(`DTEND;TZID=${TZ}:${local(e.end)}`);
    }
    if (e.weekly && e.start) lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${BYDAY_FROM(e.start)}`);
    if (e.description) lines.push(`DESCRIPTION:${icsEscape(e.description)}`);
    if (e.location) lines.push(`LOCATION:${icsEscape(e.location)}`);
    if (e.alarmMin) lines.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsEscape(e.title)}`, `TRIGGER:-PT${e.alarmMin}M`, "END:VALARM");
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

function BYDAY_FROM(start: string): string {
  const [y, m, d] = start.slice(0, 10).split("-").map(Number);
  return ["SU", "MO", "TU", "WE", "TH", "FR", "SA"][new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay()]!;
}

const ADDRESS = `${ACADEMY.brand}, ${ACADEMY.address.street}, ${ACADEMY.address.district}, ${ACADEMY.address.city}`;

/** Краен срок на задача — събитие за целия ден с напомняне предния ден. */
export function assignmentEvent(a: Assignment): IcsEvent {
  return {
    uid: `as-${a.id}`,
    title: `Срок: ${a.title}`,
    date: a.dueDate,
    description: `${a.topic}\n${a.instructions}`,
    alarmMin: 12 * 60,
  };
}

/** Урок с конкретна дата и час. */
export function lessonEvent(l: Lesson): IcsEvent {
  const [h, m] = l.startTime.split(":").map(Number);
  const endMin = (h ?? 0) * 60 + (m ?? 0) + l.durationMin;
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    uid: `ls-${l.id}`,
    title: `Урок: ${l.title}`,
    start: `${l.date}T${l.startTime}`,
    end: `${l.date}T${pad(Math.floor(endMin / 60) % 24)}:${pad(endMin % 60)}`,
    description: `${l.topic}\n${l.summary}\nПреподавател: ${l.teacher}`,
    location: l.status === "live" ? "Онлайн (връзката е в „Дневник“)" : ADDRESS,
    alarmMin: 60,
  };
}

/** Седмичните занятия на група — повтарящи се събития от следващото занятие нататък. */
export function groupScheduleEvents(g: PortalGroup, from: Date): IcsEvent[] {
  const pad = (n: number) => String(n).padStart(2, "0");
  return g.sessions.map((s) => {
    const d = new Date(from);
    d.setDate(from.getDate() + (((DAY_INDEX[s.day] ?? 0) - from.getDay() + 7) % 7));
    const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    return {
      uid: `gr-${g.id}-${BYDAY[s.day]}-${s.from.replace(":", "")}`,
      title: `${g.name} · ${g.courseCode}`,
      start: `${day}T${s.from}`,
      end: `${day}T${s.to}`,
      weekly: true,
      location: ADDRESS,
      alarmMin: 60,
    };
  });
}

/** Сваля .ics файла. Връща false, ако средата блокира изтеглянето (напр. вграден преглед). */
export function downloadIcs(ics: string, fileName: string): boolean {
  try {
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  } catch {
    return false;
  }
}
