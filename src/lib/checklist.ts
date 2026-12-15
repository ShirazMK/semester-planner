import type { ExamOfficeId, Term, TermEvent } from "../data/tuBraunschweig";
import type { Module } from "../types";
import { eventStatus, eventsFor, type TimelineItem } from "./deadlines";
import { currentTerm } from "./timeline";

/** Days before the fee is due when it becomes a warning: bank transfers take a few days */
export const FEE_WARN_DAYS = 14;
/** Days before registration closes when it becomes a warning */
export const REGISTRATION_WARN_DAYS = 7;

export type ItemState =
  /** Ticked by the student */
  | "done"
  /** Nothing to worry about yet */
  | "open"
  /** The period has not started; nothing to do yet */
  | "waiting"
  /** Close to the deadline and not ticked yet */
  | "warning"
  /** The deadline passed and it was not ticked */
  | "missed"
  /** No date to compare with (no exam office chosen) */
  | "unknown";

export interface ChecklistItem {
  /** Stable id: the fee's tick is saved under it, so it stays with its term */
  id: string;
  kind: "fee" | "registration";
  label: string;
  state: ItemState;
  deadline: TimelineItem | null;
  amount?: number | null;
  module?: Module;
}

function stateFor(
  deadline: TimelineItem | null,
  done: boolean,
  warnDays: number,
): ItemState {
  if (done) return "done";
  if (!deadline || deadline.status.days === null) return "unknown";
  const { state, days } = deadline.status;
  if (state === "past") return "missed";
  if (state === "upcoming") {
    // A single deadline (the fee) counts down; a period you can't act on yet just waits
    if (deadline.event.end !== undefined) return "waiting";
    return days <= warnDays ? "warning" : "open";
  }
  return days <= warnDays ? "warning" : "open";
}

/** Modules whose exam is coming up this term: in progress, or with an exam date ahead. */
export function examModules(modules: Module[], today: string): Module[] {
  return modules.filter(
    (m) =>
      m.status !== "passed" &&
      (m.status === "in-progress" ||
        (m.examDate !== undefined && m.examDate >= today)),
  );
}

/** The registration period of the chosen exam office that is not over yet. */
function registrationPeriod(
  terms: Term[],
  office: ExamOfficeId | null,
  today: string,
): TermEvent | null {
  if (office === null) return null;
  return (
    eventsFor(terms, office)
      .filter(
        (e) =>
          e.kind === "exam-registration" &&
          e.offices?.includes(office) &&
          e.start !== null,
      )
      // The period whose deadline is next, or the one that just closed
      .sort((a, b) => (a.end ?? a.start!).localeCompare(b.end ?? b.start!))
      .find((e) => (e.end ?? e.start!) >= today) ?? null
  );
}

/** The exam registration of the chosen office, with where it stands today. */
export function registrationDeadline(
  terms: Term[],
  office: ExamOfficeId | null,
  today: string,
): TimelineItem | null {
  const period = registrationPeriod(terms, office, today);
  return period ? { event: period, status: eventStatus(period, today) } : null;
}

/** A module that still has an exam to register for. */
export function needsRegistration(module: Module): boolean {
  return (
    module.status === "in-progress" ||
    (module.status === "planned" && module.examDate !== undefined)
  );
}

/** Registration is open, or opens, and closes within a week. */
export function registrationClosingSoon(
  deadline: TimelineItem | null,
): boolean {
  if (!deadline || deadline.status.days === null) return false;
  const { state } = deadline.status;
  if (state !== "open" && state !== "upcoming") return false;
  const close = deadline.event.end ?? deadline.event.start!;
  const daysToClose =
    state === "open"
      ? deadline.status.days
      : deadline.status.days +
        Math.round(
          (Date.parse(close) - Date.parse(deadline.event.start!)) / 86_400_000,
        );
  return daysToClose <= REGISTRATION_WARN_DAYS;
}

/** Everything to tick off this term, the most pressing first. */
export function checklistItems(
  terms: Term[],
  modules: Module[],
  office: ExamOfficeId | null,
  done: ReadonlySet<string>,
  today: string,
): ChecklistItem[] {
  const items: ChecklistItem[] = [];

  const fee = eventsFor(terms, null)
    .filter((e) => e.kind === "fee" && e.start !== null && e.start >= today)
    .sort((a, b) => a.start!.localeCompare(b.start!))[0];
  if (fee) {
    const id = `fee:${fee.id}`;
    const deadline = { event: fee, status: eventStatus(fee, today) };
    items.push({
      id,
      kind: "fee",
      label: fee.title.replace(/^Semester fee/, "Pay the semester fee"),
      state: stateFor(deadline, done.has(id), FEE_WARN_DAYS),
      deadline,
      amount: fee.amount,
    });
  }

  const term = currentTerm(terms, null, today)?.term.id ?? "next";
  const deadline = registrationDeadline(terms, office, today);
  for (const module of examModules(modules, today)) {
    const id = `register:${module.id}:${term}`;
    items.push({
      id,
      kind: "registration",
      label: `Register for ${module.name}`,
      // The module itself knows whether you registered (shown on its brick too)
      state: stateFor(
        deadline,
        module.registered === true,
        REGISTRATION_WARN_DAYS,
      ),
      deadline,
      module,
    });
  }

  const order: ItemState[] = [
    "warning",
    "missed",
    "open",
    "unknown",
    "waiting",
    "done",
  ];
  return items.sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state));
}

/** One calm sentence about what needs attention, or null when nothing does. */
export function checklistWarning(items: ChecklistItem[]): string | null {
  const warnings = items.filter((i) => i.state === "warning");
  if (warnings.length === 0) return null;
  const fee = warnings.find((i) => i.kind === "fee");
  const registrations = warnings.filter((i) => i.kind === "registration");
  const parts: string[] = [];
  if (fee?.deadline) {
    const days = fee.deadline.status.days!;
    parts.push(
      days === 0
        ? "The semester fee is due today"
        : `The semester fee is due in ${days} ${days === 1 ? "day" : "days"}`,
    );
  }
  if (registrations.length > 0) {
    const days = registrations[0].deadline!.status.days!;
    const when =
      days === 0 ? "today" : `in ${days} ${days === 1 ? "day" : "days"}`;
    const count =
      registrations.length === 1
        ? "1 exam is"
        : `${registrations.length} exams are`;
    parts.push(`registration closes ${when} and ${count} not ticked yet`);
  }
  const sentence = parts.join(", and ");
  return sentence[0].toUpperCase() + sentence.slice(1) + ".";
}
