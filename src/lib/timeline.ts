import type { ExamOfficeId, Term, TermEvent } from "../data/tuBraunschweig";
import { eventStatus, type EventStatus } from "./deadlines";
import { daysBetween } from "./stats";

export interface Range {
  start: string;
  end: string;
  /** Number of days shown, both ends included */
  days: number;
}

export interface PlacedEvent {
  event: TermEvent;
  status: EventStatus;
  /** Left edge and width in percent of the timeline */
  left: number;
  width: number;
  /** Row for bars, so periods never overlap; single deadlines are pins (lane -1) */
  lane: number;
}

function lastDay(event: TermEvent): string {
  return event.end ?? event.start!;
}

function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * The term to show: the first one that is not over yet. Events of other exam
 * offices are left out, and so are dates that are not announced yet.
 */
export function currentTerm(
  terms: Term[],
  office: ExamOfficeId | null,
  today: string,
) {
  for (const term of terms) {
    const events = term.events.filter(
      (e) =>
        e.start !== null &&
        (!e.offices || (office !== null && e.offices.includes(office))),
    );
    if (events.length === 0) continue;
    const start = events.map((e) => e.start!).sort()[0];
    const end = events.map(lastDay).sort().at(-1)!;
    if (today <= end) {
      return {
        term,
        events,
        range: { start, end, days: daysBetween(start, end) + 1 },
      };
    }
  }
  return null;
}

/** Percent position of the start of a day. */
export function position(range: Range, iso: string): number {
  return (daysBetween(range.start, iso) / range.days) * 100;
}

/** Puts every period on the first row where it does not overlap another one. */
export function placeEvents(
  events: TermEvent[],
  range: Range,
  today: string,
): PlacedEvent[] {
  const laneEnds: string[] = [];
  return [...events]
    .sort(
      (a, b) =>
        a.start!.localeCompare(b.start!) ||
        lastDay(b).localeCompare(lastDay(a)),
    )
    .map((event) => {
      const left = position(range, event.start!);
      const status = eventStatus(event, today);
      if (event.end === undefined)
        return { event, status, left, width: 0, lane: -1 };
      const width = position(range, addDays(event.end, 1)) - left;
      let lane = laneEnds.findIndex((end) => end < event.start!);
      if (lane === -1) lane = laneEnds.length;
      laneEnds[lane] = event.end;
      return { event, status, left, width, lane };
    });
}

export interface MonthTick {
  label: string;
  left: number;
}

const monthName = new Intl.DateTimeFormat("en", {
  month: "short",
  timeZone: "UTC",
});

/** A tick at the first day of every month inside the range. */
export function monthTicks(range: Range): MonthTick[] {
  const ticks: MonthTick[] = [];
  const date = new Date(`${range.start.slice(0, 7)}-01T00:00:00Z`);
  for (;;) {
    date.setUTCMonth(date.getUTCMonth() + 1);
    const iso = date.toISOString().slice(0, 10);
    if (iso > range.end) break;
    ticks.push({ label: monthName.format(date), left: position(range, iso) });
  }
  return ticks;
}
