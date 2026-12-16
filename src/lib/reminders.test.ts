import { describe, expect, it } from "vitest";
import { TERMS } from "../data/tuBraunschweig";
import type { Module } from "../types";
import {
  addDays,
  DEFAULT_REMINDER_SETTINGS,
  dueReminders,
  markSent,
  parseReminderSettings,
  plannedReminders,
  shortDate,
} from "./reminders";

const mod = (id: string, extra: Partial<Module> = {}): Module => ({
  id,
  name: `Module ${id}`,
  ects: 5,
  semester: 3,
  status: "in-progress",
  ...extra,
});
const none = new Set<string>();
const settings = { enabled: true, examDays: 3 };

describe("helpers", () => {
  it("adds days across months and years", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
  });

  it("writes short dates", () => {
    expect(shortDate("2027-02-01")).toBe("Mon 1 Feb");
  });

  it("parses settings and falls back on anything odd", () => {
    expect(parseReminderSettings({ enabled: true, examDays: 7 })).toEqual({
      enabled: true,
      examDays: 7,
    });
    expect(parseReminderSettings({ enabled: "yes", examDays: 5 })).toEqual(
      DEFAULT_REMINDER_SETTINGS,
    );
    expect(parseReminderSettings(null)).toEqual(DEFAULT_REMINDER_SETTINGS);
  });
});

describe("plannedReminders", () => {
  const today = "2026-12-14";

  it("reminds about the fee 7 days and 1 day before it is due", () => {
    const fee = plannedReminders(TERMS, [], null, none, settings, today);
    expect(fee.map((r) => [r.sendOn, r.until])).toEqual([
      ["2027-01-25", "2027-02-01"],
      ["2027-01-31", "2027-02-01"],
    ]);
    expect(fee[0].title).toBe("Semester fee due on Mon 1 Feb");
    expect(fee[0].body).toContain("473,36 €");
  });

  it("drops the fee once it is ticked as paid", () => {
    const fee = plannedReminders(TERMS, [], null, none, settings, today);
    const paid = new Set([fee[0].group]);
    expect(plannedReminders(TERMS, [], null, paid, settings, today)).toEqual(
      [],
    );
  });

  it("reminds about registration only with an exam office and unregistered exams", () => {
    const modules = [mod("a"), mod("b", { registered: true })];
    const noOffice = plannedReminders(
      TERMS,
      modules,
      null,
      none,
      settings,
      today,
    );
    expect(noOffice.some((r) => r.group.includes("registration"))).toBe(false);

    const withOffice = plannedReminders(
      TERMS,
      modules,
      "informatik",
      none,
      settings,
      today,
    );
    const closes = withOffice.filter((r) => r.group.endsWith(":closes"));
    expect(closes.map((r) => r.sendOn)).toEqual(["2027-01-08", "2027-01-14"]);
    expect(closes[0].title).toBe("Exam registration closes on Fri 15 Jan");
    expect(closes[0].body).toBe(
      "Not registered yet: Module a. Register in TUconnect.",
    );
    const opens = withOffice.find((r) => r.group.endsWith(":opens"));
    expect(opens?.sendOn).toBe("2026-12-15");

    const allRegistered = plannedReminders(
      TERMS,
      [mod("a", { registered: true })],
      "informatik",
      none,
      settings,
      today,
    );
    expect(allRegistered.some((r) => r.group.endsWith(":closes"))).toBe(false);
  });

  it("reminds about each exam ahead, as many days before as chosen", () => {
    const modules = [
      mod("soon", { examDate: "2027-01-10", registered: true }),
      mod("gone", { examDate: "2026-12-01" }),
      mod("done", { status: "passed", grade: 2, examDate: "2027-01-10" }),
    ];
    const exams = plannedReminders(
      TERMS,
      modules,
      null,
      none,
      { enabled: true, examDays: 7 },
      today,
    ).filter((r) => r.group.startsWith("exam:"));
    expect(exams).toHaveLength(1);
    expect(exams[0]).toMatchObject({
      sendOn: "2027-01-03",
      until: "2027-01-10",
      title: "Module soon exam on Sun 10 Jan",
      body: "You are registered. Good luck!",
    });
  });

  it("keeps reminders whose deadline is still ahead, even if their day passed", () => {
    const late = plannedReminders(
      TERMS,
      [],
      null,
      none,
      settings,
      "2027-01-30",
    );
    expect(late.map((r) => r.sendOn)).toEqual(["2027-01-25", "2027-01-31"]);
    // Once it is due, the next fee takes over (its amount is not announced yet)
    const next = plannedReminders(
      TERMS,
      [],
      null,
      none,
      settings,
      "2027-02-02",
    );
    expect(next.map((r) => r.until)).toEqual(["2027-08-01", "2027-08-01"]);
    expect(next[0].body).not.toContain("€");
  });
});

describe("dueReminders and markSent", () => {
  const reminders = plannedReminders(
    TERMS,
    [mod("a", { examDate: "2027-01-10" })],
    null,
    none,
    settings,
    "2026-12-14",
  );

  it("shows nothing before a reminder's day", () => {
    expect(dueReminders(reminders, none, "2026-12-14")).toEqual([]);
  });

  it("shows a reminder on its day, and only the latest stage of a group", () => {
    expect(
      dueReminders(reminders, none, "2027-01-07").map((r) => r.id),
    ).toEqual(["exam:a:2027-01-10:3"]);
    // Opened the app late: the 1-day fee reminder replaces the 7-day one
    expect(
      dueReminders(reminders, none, "2027-01-31").map((r) => r.sendOn),
    ).toEqual(["2027-01-31"]);
  });

  it("never shows a reminder twice, and skips earlier stages it replaced", () => {
    const shown = dueReminders(reminders, none, "2027-01-31");
    const sent = new Set(markSent(reminders, shown, []));
    expect(sent.size).toBe(2);
    expect(dueReminders(reminders, sent, "2027-01-31")).toEqual([]);
    expect(dueReminders(reminders, sent, "2027-02-01")).toEqual([]);
  });

  it("forgets ids of reminders that no longer exist", () => {
    expect(markSent(reminders, [], ["gone:1"])).toEqual([]);
  });
});
