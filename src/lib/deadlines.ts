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

/** A short sentence, also read out by screen readers. */
export function describeStatus(item: TimelineItem): string {
  const { event, status } = item;
  const single = event.end === undefined;
  switch (status.state) {
    case "tba":
      return `${event.title}: not announced yet`;
    case "upcoming":
      return status.days === 1
        ? `${event.title} ${single ? "is due" : "opens"} tomorrow`
        : `${event.title} ${single ? "is due" : "opens"} in ${status.days} days`;
    case "open":
      if (single) return `${event.title} is due today`;
      return status.days === 0
        ? `${event.title} ends today`
        : `${event.title} is open, ${status.days} ${status.days === 1 ? "day" : "days"} left`;
    case "past":
      return `${event.title} is over`;
  }
}
