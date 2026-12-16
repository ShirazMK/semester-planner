import type { ExamOfficeId, Term } from "../data/tuBraunschweig";
import type { Module } from "../types";
import { eventsFor } from "./deadlines";
import { studyPlan } from "./study";

/** One all-day entry in the calendar. */
export interface CalendarEntry {
  /** Stable, so importing the file again updates entries instead of doubling them */
  uid: string;
  date: string;
  title: string;
  description?: string;
  url?: string;
}

/**
 * Reminders, relative to the start of an all-day event (midnight):
 * 9:00 seven days before, and 9:00 the day before.
 */
export const REMINDERS = ["-P6DT15H", "-PT15H"] as const;

/** Escapes text values (RFC 5545, 3.3.11). */
export function escapeText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

const encoder = new TextEncoder();

/**
 * Folds a content line to at most 75 octets (RFC 5545, 3.1): the rest goes on
 * the next line, which starts with a space. Never splits a UTF-8 character.
 */
export function foldLine(line: string): string {
  const parts: string[] = [];
  let current = "";
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    // Continuation lines lose one octet to the leading space
    const limit = parts.length === 0 ? 75 : 74;
    if (size + bytes > limit) {
      parts.push(current);
      current = "";
      size = 0;
    }
    current += char;
    size += bytes;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

const compact = (iso: string) => iso.replace(/-/g, "");

function nextDay(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

/** UTC timestamp in the form 20261214T093000Z */
function stamp(now: Date): string {
  return now
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

/** The whole calendar file, with CRLF line endings as the standard asks. */
export function buildCalendar(
  entries: CalendarEntry[],
  now = new Date(),
): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Semester Planner//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Semester Planner",
  ];
  for (const entry of entries) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${entry.uid}`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART;VALUE=DATE:${compact(entry.date)}`,
      `DTEND;VALUE=DATE:${compact(nextDay(entry.date))}`,
      `SUMMARY:${escapeText(entry.title)}`,
      ...(entry.description
        ? [`DESCRIPTION:${escapeText(entry.description)}`]
        : []),
      ...(entry.url ? [`URL:${entry.url}`] : []),
      "TRANSP:TRANSPARENT",
    );
    for (const trigger of REMINDERS) {
      lines.push(
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        `DESCRIPTION:${escapeText(entry.title)}`,
        `TRIGGER:${trigger}`,
        "END:VALARM",
      );
    }
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}

/** Exams of modules not passed yet, and the deadlines a student acts on. */
export function calendarEntries(
  terms: Term[],
  modules: Module[],
  office: ExamOfficeId | null,
  today: string,
): CalendarEntry[] {
  const entries: CalendarEntry[] = [];

  for (const m of modules) {
    if (m.status === "passed" || !m.examDate || m.examDate < today) continue;
    entries.push({
      uid: `exam-${m.id}@semester-planner`,
      date: m.examDate,
      title: `Exam: ${m.name}`,
      description: m.registered
        ? "You are registered for this exam."
        : "Not registered yet: register in TUconnect before the registration period ends.",
    });
    // The first study day (#64)
    const plan = studyPlan(m, today);
    if (plan && plan.start >= today)
      entries.push({
        uid: `study-${m.id}@semester-planner`,
        date: plan.start,
        title: `Start studying: ${m.name}`,
        description: `${plan.total} study days until the exam on ${m.examDate}.`,
      });
  }

  for (const event of eventsFor(terms, office)) {
    if (event.start === null) continue;
    const description = [event.note, `Source: ${event.source.label}`]
      .filter(Boolean)
      .join("\n");
    const add = (suffix: string, date: string, title: string) => {
      if (date < today) return;
      entries.push({
        uid: `${event.id}${suffix}@semester-planner`,
        date,
        title,
        description,
        url: event.source.url,
      });
    };
    switch (event.kind) {
      case "fee":
        add("", event.start, `Due: ${event.title}`);
        break;
      case "exam-withdrawal":
        add("", event.start, event.title);
        break;
      case "exam-registration":
        add("-opens", event.start, `${event.title} opens`);
        if (event.end) add("-closes", event.end, `${event.title} closes`);
        break;
    }
  }

  return entries.sort((a, b) => a.date.localeCompare(b.date));
}
