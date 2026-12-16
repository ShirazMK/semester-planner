import { describe, expect, it } from "vitest";
import { TERMS } from "../data/tuBraunschweig";
import type { Module } from "../types";
import { buildCalendar, calendarEntries, escapeText, foldLine } from "./ics";

const now = new Date("2026-12-14T09:30:00Z");
const octets = (s: string) => new TextEncoder().encode(s).length;

describe("escapeText", () => {
  it("escapes backslashes, semicolons, commas and newlines", () => {
    expect(escapeText("a\\b; c, d\ne")).toBe("a\\\\b\\; c\\, d\\ne");
  });

  it("puts exactly one backslash before a semicolon", () => {
    expect(escapeText("a;b")).toBe(String.raw`a\;b`);
    expect(escapeText("a;b")).toHaveLength(4);
  });
});

describe("foldLine", () => {
  it("leaves short lines alone", () => {
    expect(foldLine("SUMMARY:Exam")).toBe("SUMMARY:Exam");
  });

  it("folds at 75 octets without splitting characters", () => {
    const line = `DESCRIPTION:${"Prüfungsanmeldung ".repeat(12)}`;
    const parts = foldLine(line).split("\r\n");
    expect(parts.length).toBeGreaterThan(1);
    for (const part of parts) expect(octets(part)).toBeLessThanOrEqual(75);
    expect(parts.slice(1).every((p) => p.startsWith(" "))).toBe(true);
    // Unfolding gives the original line back
    expect(parts.map((p, i) => (i ? p.slice(1) : p)).join("")).toBe(line);
  });
});

describe("buildCalendar", () => {
  const ics = buildCalendar(
    [
      {
        uid: "exam-db@semester-planner",
        date: "2027-02-10",
        title: "Exam: Databases, part 1",
      },
    ],
    now,
  );

  it("is a valid calendar with CRLF line endings", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
  });

  it("writes all-day events that end the next day", () => {
    expect(ics).toContain("DTSTART;VALUE=DATE:20270210\r\n");
    expect(ics).toContain("DTEND;VALUE=DATE:20270211\r\n");
    expect(ics).toContain("DTSTAMP:20261214T093000Z\r\n");
    expect(ics).toContain("SUMMARY:Exam: Databases\\, part 1\r\n");
  });

  it("adds reminders a week and a day before, at 9:00", () => {
    expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(2);
    expect(ics).toContain("TRIGGER:-P6DT15H");
    expect(ics).toContain("TRIGGER:-PT15H");
  });

  it("ends a month correctly", () => {
    expect(
      buildCalendar([{ uid: "x", date: "2027-01-31", title: "x" }], now),
    ).toContain("DTEND;VALUE=DATE:20270201");
  });
});

describe("calendarEntries", () => {
  const modules: Module[] = [
    {
      id: "db",
      name: "Databases",
      ects: 6,
      semester: 3,
      status: "in-progress",
      examDate: "2027-02-10",
      registered: true,
    },
    {
      id: "an",
      name: "Analysis",
      ects: 9,
      semester: 1,
      status: "passed",
      examDate: "2027-02-01",
    },
    {
      id: "old",
      name: "Old",
      ects: 5,
      semester: 1,
      status: "in-progress",
      examDate: "2026-12-01",
    },
  ];

  it("has upcoming exams and the deadlines to act on, by date", () => {
    const entries = calendarEntries(TERMS, modules, "informatik", "2026-12-14");
    expect(entries.map((e) => e.title)).toEqual([
      "Exam registration opens",
      "Exam registration closes",
      "Start studying: Databases",
      "Due: Semester fee for summer 2027 (re-registration)",
      "Exam: Databases",
      "Due: Semester fee for winter 2027/28 (re-registration)",
    ]);
    expect(
      entries.find((e) => e.title === "Exam: Databases")!.description,
    ).toMatch(/registered/);
  });

  it("keeps the same ids, so importing again updates entries", () => {
    const a = calendarEntries(TERMS, modules, "informatik", "2026-12-14");
    const b = calendarEntries(TERMS, modules, "informatik", "2026-12-20");
    expect(b.map((e) => e.uid)).toEqual(a.slice(1).map((e) => e.uid));
  });

  it("leaves out exam office dates when none is chosen", () => {
    const entries = calendarEntries(TERMS, [], null, "2026-12-14");
    expect(entries.every((e) => e.title.startsWith("Due:"))).toBe(true);
  });
});
