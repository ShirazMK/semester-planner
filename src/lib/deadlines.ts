import type { ExamOfficeId, Term, TermEvent } from "../data/tuBraunschweig";
import { daysBetween } from "./stats";

export type EventState = "tba" | "upcoming" | "open" | "past";

export interface EventStatus {
  state: EventState;
  /** Days until it starts (upcoming), until it ends (open), since it ended (past) */
  days: number | null;
}

/** The kinds a student has to act on, used for "what is next?" */
const ACTIONABLE = new Set(["fee", "exam-registration", "exam-withdrawal"]);

/** Where an event stands on a given day. A single deadline is "open" on its own day. */
export function eventStatus(event: TermEvent, today: string): EventStatus {
  if (event.start === null) return { state: "tba", days: null };
  const end = event.end ?? event.start;
  if (today < event.start)
    return { state: "upcoming", days: daysBetween(today, event.start) };
  if (today <= end) return { state: "open", days: daysBetween(today, end) };
  return { state: "past", days: daysBetween(end, today) };
}

/** Events that apply to everyone, plus the ones of the chosen exam office. */
export function eventsFor(
  terms: Term[],
  office: ExamOfficeId | null,
): TermEvent[] {
  return terms.flatMap((term) =>
    term.events.filter(
      (e) => !e.offices || (office !== null && e.offices.includes(office)),
    ),
  );
}

export interface TimelineItem {
  event: TermEvent;
  status: EventStatus;
}

/** The date that matters next: the end of an open period, otherwise the start. */
function keyDate(item: TimelineItem): string {
  const { event, status } = item;
  if (event.start === null) return "9999-12-31";
  return status.state === "open" ? (event.end ?? event.start) : event.start;
}

/** Everything that is not over yet, soonest first; unannounced dates at the end. */
export function upcomingEvents(
  events: TermEvent[],
  today: string,
): TimelineItem[] {
  return events
    .map((event) => ({ event, status: eventStatus(event, today) }))
    .filter((item) => item.status.state !== "past")
    .sort(
      (a, b) =>
        keyDate(a).localeCompare(keyDate(b)) ||
        a.event.title.localeCompare(b.event.title),
    );
}

/** The next thing the student has to do something about (pay, register, withdraw). */
export function nextDeadline(
  events: TermEvent[],
  today: string,
): TimelineItem | null {
  return (
    upcomingEvents(events, today).find(
      (item) => ACTIONABLE.has(item.event.kind) && item.status.state !== "tba",
    ) ?? null
  );
}

/** What is happening, without the title: "opens tomorrow", "is due in 12 days". */
export function statusPhrase(item: TimelineItem): string {
  const { event, status } = item;
  const single = event.end === undefined;
  // You open a registration, but a lecture period or a break just starts
  const isRegistration = event.kind === "exam-registration";
  const opens = isRegistration ? "opens" : "starts";
  const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
  switch (status.state) {
    case "tba":
      return "not announced yet";
    case "upcoming":
      return status.days === 1
        ? `${single ? "is due" : opens} tomorrow`
        : `${single ? "is due" : opens} in ${status.days} days`;
    case "open":
      if (single) return "is due today";
      if (status.days === 0) return "ends today";
      return isRegistration
        ? `is open, ${days(status.days!)} left`
        : `ends in ${days(status.days!)}`;
    case "past":
      return "is over";
  }
}

/** A short sentence, also read out by screen readers. */
export function describeStatus(item: TimelineItem): string {
  const phrase = statusPhrase(item);
  return item.status.state === "tba"
    ? `${item.event.title}: ${phrase}`
    : `${item.event.title} ${phrase}`;
}

/** Days before a deadline when it becomes urgent */
export const URGENT_DAYS = 7;

/** Something to act on that is open now or opens within a week. */
export function isUrgent(item: TimelineItem): boolean {
  if (!ACTIONABLE.has(item.event.kind) || item.status.days === null)
    return false;
  if (item.status.state === "open")
    return item.status.days <= URGENT_DAYS || item.event.end === undefined;
  return item.status.state === "upcoming" && item.status.days <= URGENT_DAYS;
}
