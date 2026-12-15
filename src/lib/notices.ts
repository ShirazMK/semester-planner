import type { ExamOfficeId, Term } from "../data/tuBraunschweig";
import type { Module } from "../types";
import { checklistItems } from "./checklist";
import { eventStatus, eventsFor } from "./deadlines";

export type NoticeKind = "deadline" | "cancelled" | "room" | "info";

export interface Notice {
  /** Stable: a notice you filed away stays filed, a new stage of it comes back */
  id: string;
  kind: NoticeKind;
  urgent: boolean;
  title: string;
  body?: string;
  /** The module it is about; a cancelled session leaves a gap in its brick */
  moduleId?: string;
  /** Where it comes from, e.g. "Your checklist" or "Stud.IP" */
  from: string;
}

const days = (n: number) =>
  n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`;

/**
 * Notices the planner can work out by itself, from the official dates and
 * the checklist. Stud.IP changes are added on top of these later (#48).
 */
export function localNotices(
  terms: Term[],
  modules: Module[],
  office: ExamOfficeId | null,
  feePaid: ReadonlySet<string>,
  today: string,
): Notice[] {
  const notices: Notice[] = [];
  const items = checklistItems(terms, modules, office, feePaid, today);

  const fee = items.find((i) => i.kind === "fee" && i.state === "warning");
  if (fee?.deadline) {
    const left = fee.deadline.status.days!;
    notices.push({
      // A new notice for the last 3 days, even if the 2-week one was filed
      id: `${fee.id}:${left <= 3 ? "final" : "soon"}`,
      kind: "deadline",
      urgent: left <= 3,
      title: `Semester fee due ${days(left)}`,
      body: "Transfers take a few days. TUconnect shows your amount and payment reference. Already paid? Tick it in your checklist.",
      from: "Your checklist",
    });
  }

  const register = items.filter(
    (i) => i.kind === "registration" && i.state === "warning",
  );
  if (register.length > 0) {
    const left = register[0].deadline!.status.days!;
    const names = register.map((i) => i.module!.name);
    notices.push({
      id: `${register[0].deadline!.event.id}:closing:${left <= 2 ? "final" : "soon"}`,
      kind: "deadline",
      urgent: true,
      title: `Exam registration closes ${days(left)}`,
      body: `Not registered yet: ${names.join(", ")}.`,
      from: "Your checklist",
    });
  }

  const missed = items.filter((i) => i.state === "missed");
  if (missed.length > 0) {
    notices.push({
      id: `${missed[0].deadline!.event.id}:missed`,
      kind: "deadline",
      urgent: true,
      title: "Exam registration is closed",
      body: `Not registered: ${missed.map((i) => i.module!.name).join(", ")}. Ask your exam office what you can still do.`,
      from: "Your checklist",
    });
  }

  // A friendly heads-up the day before a registration period opens, and on the day
  for (const event of eventsFor(terms, office)) {
    if (event.kind !== "exam-registration" || event.start === null) continue;
    const status = eventStatus(event, today);
    const opensSoon = status.state === "upcoming" && status.days === 1;
    const opensToday = status.state === "open" && event.start === today;
    if (!opensSoon && !opensToday) continue;
    notices.push({
      id: `${event.id}:opens`,
      kind: "info",
      urgent: false,
      title: `${event.title} opens ${opensToday ? "today" : "tomorrow"}`,
      body: event.end
        ? `It stays open until ${new Date(`${event.end}T00:00:00Z`).toLocaleDateString(undefined, { day: "numeric", month: "long", timeZone: "UTC" })}.`
        : undefined,
      from: "TU Braunschweig dates",
    });
  }

  return notices;
}

/** Urgent first; otherwise keep the order they came in. */
export function sortNotices(notices: Notice[]): Notice[] {
  return [...notices].sort((a, b) => Number(b.urgent) - Number(a.urgent));
}

/** Modules with a cancelled session nobody has looked at yet. */
export function gapModules(
  notices: Notice[],
  seen: ReadonlySet<string>,
): Set<string> {
  return new Set(
    notices
      .filter((n) => n.kind === "cancelled" && n.moduleId && !seen.has(n.id))
      .map((n) => n.moduleId!),
  );
}
