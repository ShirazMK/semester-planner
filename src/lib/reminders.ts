import type { ExamOfficeId, Term } from "../data/tuBraunschweig";
import type { Module } from "../types";
import { examModules, registrationDeadline } from "./checklist";
import { eventsFor } from "./deadlines";
import { studyPlan } from "./study";

/**
 * A reminder the planner can send as a notification. It is worked out in the
 * browser from the same data as the checklist, so the server only has to send
 * what it is given (#60).
 */
export interface Reminder {
  /** Stable: a reminder that was sent is never sent again */
  id: string;
  /** Reminders about the same thing: only the latest due one is shown */
  group: string;
  /** First day it may be sent, YYYY-MM-DD */
  sendOn: string;
  /** Last day it still makes sense, e.g. the deadline itself */
  until: string;
  title: string;
  body: string;
}

export interface ReminderSettings {
  enabled: boolean;
  /** Days before an exam to send its reminder */
  examDays: number;
}

export const EXAM_DAY_CHOICES = [1, 3, 7, 14] as const;
export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: false,
  examDays: 3,
};

/** How many days before the fee and the end of registration to remind. */
export const DEADLINE_STAGES = [7, 1] as const;

export function parseReminderSettings(raw: unknown): ReminderSettings {
  if (typeof raw !== "object" || raw === null) return DEFAULT_REMINDER_SETTINGS;
  const r = raw as Record<string, unknown>;
  return {
    enabled: r.enabled === true,
    examDays: EXAM_DAY_CHOICES.includes(
      r.examDays as (typeof EXAM_DAY_CHOICES)[number],
    )
      ? (r.examDays as number)
      : DEFAULT_REMINDER_SETTINGS.examDays,
  };
}

export function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** "Mon 1 Feb": dates, not "in 3 days", so a late reminder is still right. */
export function shortDate(iso: string): string {
  return dayFormat.format(new Date(`${iso}T00:00:00Z`)).replace(",", "");
}

function list(names: string[]): string {
  return names.length <= 1
    ? names.join("")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/** Every reminder still ahead or still worth sending, soonest first. */
export function plannedReminders(
  terms: Term[],
  modules: Module[],
  office: ExamOfficeId | null,
  done: ReadonlySet<string>,
  settings: ReminderSettings,
  today: string,
): Reminder[] {
  const reminders: Reminder[] = [];
  const add = (reminder: Reminder) => {
    if (reminder.until >= today) reminders.push(reminder);
  };

  // The next semester fee, unless it is ticked as paid
  const fee = eventsFor(terms, null)
    .filter((e) => e.kind === "fee" && e.start !== null && e.start >= today)
    .sort((a, b) => a.start!.localeCompare(b.start!))[0];
  if (fee && !done.has(`fee:${fee.id}`)) {
    const amount =
      typeof fee.amount === "number"
        ? ` (${fee.amount.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €)`
        : "";
    for (const before of DEADLINE_STAGES) {
      add({
        id: `fee:${fee.id}:${before}`,
        group: `fee:${fee.id}`,
        sendOn: addDays(fee.start!, -before),
        until: fee.start!,
        title: `Semester fee due on ${shortDate(fee.start!)}`,
        body: `Pay the fee${amount} in time: bank transfers take a few days. Already paid? Tick it in your checklist.`,
      });
    }
  }

  // Exam registration of the chosen exam office
  const registration = registrationDeadline(terms, office, today);
  const unregistered = examModules(modules, today).filter((m) => !m.registered);
  if (registration && registration.event.start !== null) {
    const { event } = registration;
    const close = event.end ?? event.start!;
    add({
      id: `${event.id}:opens`,
      group: `${event.id}:opens`,
      sendOn: event.start!,
      until: event.start!,
      title: "Exam registration opens today",
      body: event.end
        ? `You can register in TUconnect until ${shortDate(event.end)}.`
        : "Register in TUconnect.",
    });
    if (unregistered.length > 0) {
      for (const before of DEADLINE_STAGES) {
        add({
          id: `${event.id}:closes:${before}`,
          group: `${event.id}:closes`,
          sendOn: addDays(close, -before),
          until: close,
          title: `Exam registration closes on ${shortDate(close)}`,
          body: `Not registered yet: ${list(unregistered.map((m) => m.name))}. Register in TUconnect.`,
        });
      }
    }
  }

  // Each exam that is still ahead
  for (const m of modules) {
    if (m.status === "passed" || !m.examDate || m.examDate < today) continue;
    add({
      id: `exam:${m.id}:${m.examDate}:${settings.examDays}`,
      group: `exam:${m.id}`,
      sendOn: addDays(m.examDate, -settings.examDays),
      until: m.examDate,
      title: `${m.name} exam on ${shortDate(m.examDate)}`,
      body: m.registered
        ? "You are registered. Good luck!"
        : "You are not registered yet: check TUconnect.",
    });
  }

  // The first study day of each exam (#64)
  for (const m of modules) {
    const plan = studyPlan(m, today);
    if (!plan || plan.phase !== "before") continue;
    add({
      id: `study:${m.id}:${plan.start}`,
      group: `study:${m.id}`,
      sendOn: plan.start,
      until: plan.start,
      title: `Start studying for ${m.name}`,
      body: `${plan.total} days until the exam on ${shortDate(m.examDate!)}.`,
    });
  }

  return reminders.sort(
    (a, b) => a.sendOn.localeCompare(b.sendOn) || a.id.localeCompare(b.id),
  );
}

/**
 * What to show today: reminders whose day has come and that still make sense,
 * not sent before, and only the latest one of each group.
 */
export function dueReminders(
  reminders: Reminder[],
  sent: ReadonlySet<string>,
  today: string,
): Reminder[] {
  const latest = new Map<string, Reminder>();
  for (const r of reminders) {
    if (r.sendOn > today || r.until < today) continue;
    const current = latest.get(r.group);
    if (!current || r.sendOn > current.sendOn) latest.set(r.group, r);
  }
  return [...latest.values()].filter((r) => !sent.has(r.id));
}

/**
 * The ids to remember as sent after showing some reminders: each one, plus the
 * earlier stages of its group. Ids of reminders that no longer exist are
 * dropped, so the list does not grow forever.
 */
export function markSent(
  reminders: Reminder[],
  shown: Reminder[],
  sent: readonly string[],
): string[] {
  const current = new Set(reminders.map((r) => r.id));
  const ids = new Set(sent.filter((id) => current.has(id)));
  for (const s of shown) {
    for (const r of reminders)
      if (r.group === s.group && r.sendOn <= s.sendOn) ids.add(r.id);
  }
  return [...ids];
}
