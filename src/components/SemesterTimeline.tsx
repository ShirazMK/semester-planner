import type { CSSProperties } from "react";
import {
  BINDING_NOTE,
  EXAM_OFFICES,
  TERMS,
  type EventKind,
  type ExamOfficeId,
} from "../data/tuBraunschweig";
import { useToday } from "../hooks/useToday";
import type { Module } from "../types";
import { CalendarButton } from "./CalendarButton";
import {
  describeStatus,
  isUrgent,
  statusPhrase,
  nextDeadline,
  upcomingEvents,
} from "../lib/deadlines";
import {
  currentTerm,
  monthTicks,
  placeEvents,
  position,
} from "../lib/timeline";

interface SemesterTimelineProps {
  /** For the exams in the calendar export */
  modules?: Module[];
  office: ExamOfficeId | null;
  onOfficeChange: (office: ExamOfficeId | null) => void;
}

const shortDate = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const longDate = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const euro = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
});
/** "is due in 12 days" becomes "Due in 12 days" under a row's own title */
const listPhrase = (item: Parameters<typeof statusPhrase>[0]) => {
  const phrase = statusPhrase(item).replace(/^is /, "");
  return phrase[0].toUpperCase() + phrase.slice(1);
};
const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);

const PIN_LABELS: Partial<Record<EventKind, string>> = {
  fee: "Fee due",
  "exam-withdrawal": "Withdraw by",
};

/** The semester as a measuring tape: periods are bars, deadlines are pins, today is a line. */
export function SemesterTimeline({
  modules = [],
  office,
  onOfficeChange,
}: SemesterTimelineProps) {
  const today = useToday();
  const current = currentTerm(TERMS, office, today);
  if (!current) return null;

  const { term, events, range } = current;
  const placed = placeEvents(events, range, today);
  const bars = placed.filter((p) => p.lane >= 0);
  const pins = placed.filter((p) => p.lane < 0);
  const lanes = Math.max(1, ...bars.map((b) => b.lane + 1));
  const todayLeft =
    today >= range.start && today <= range.end ? position(range, today) : null;

  // The list also shows dates that are not announced yet, from every term
  const termEvents = TERMS.flatMap((t) =>
    t.events.filter(
      (e) => !e.offices || (office !== null && e.offices.includes(office)),
    ),
  );
  const upcoming = upcomingEvents(termEvents, today);
  const next = nextDeadline(termEvents, today);

  return (
    <section className="panel timeline" aria-labelledby="timeline-title">
      <div className="panel__header timeline__header">
        <div>
          <h2 className="panel__title" id="timeline-title">
            Semester timeline
          </h2>
          <p className="panel__hint">{term.name} · TU Braunschweig</p>
        </div>
        <div className="timeline__tools">
          <label className="office-picker">
            <span>Exam office</span>
            <select
              name="exam-office"
              value={office ?? ""}
              onChange={(e) =>
                onOfficeChange((e.target.value || null) as ExamOfficeId | null)
              }
            >
              <option value="">Choose yours…</option>
              {Object.entries(EXAM_OFFICES).map(([id, info]) => (
                <option key={id} value={id}>
                  {info.name}
                </option>
              ))}
            </select>
          </label>
          <CalendarButton modules={modules} office={office} />
        </div>
      </div>

      {next && (
        <div
          className={`next-up${isUrgent(next) ? " next-up--urgent" : ""}`}
          role="status"
        >
          <div className="next-up__count" aria-hidden="true">
            <strong>{next.status.days === 0 ? "!" : next.status.days}</strong>
            <span>
              {next.status.days === 0
                ? "today"
                : next.status.days === 1
                  ? "day"
                  : "days"}
            </span>
          </div>
          <div className="next-up__text">
            <span className="next-up__label">Next up</span>
            <strong>{describeStatus(next)}</strong>
            <span className="next-up__date">
              {longDate.format(
                toDate(
                  next.status.state === "open"
                    ? (next.event.end ?? next.event.start!)
                    : next.event.start!,
                ),
              )}
              {typeof next.event.amount === "number" &&
                ` · ${euro.format(next.event.amount)}`}
            </span>
          </div>
        </div>
      )}

      <div className="tape" aria-hidden="true">
        <div className="tape__pins">
          {pins.map((pin) => (
            <span
              key={pin.event.id}
              className={`pin pin--${pin.event.kind} pin--${pin.status.state}`}
              style={{ left: `${pin.left}%`, "--x": pin.left } as CSSProperties}
            >
              <span className="pin__flag">
                {PIN_LABELS[pin.event.kind] ?? pin.event.title} ·{" "}
                {shortDate.format(toDate(pin.event.start!))}
              </span>
            </span>
          ))}
        </div>
        <div
          className="tape__lanes"
          style={{ "--lanes": lanes } as CSSProperties}
        >
          {bars.map((bar) => (
            <span
              key={bar.event.id}
              className={`bar bar--${bar.event.kind} bar--${bar.status.state}${isUrgent(bar) ? " bar--urgent" : ""}`}
              style={
                {
                  left: `${bar.left}%`,
                  width: `${bar.width}%`,
                  "--lane": bar.lane,
                } as CSSProperties
              }
              title={`${bar.event.title}: ${shortDate.format(toDate(bar.event.start!))} – ${shortDate.format(toDate(bar.event.end!))}`}
            >
              <span className="bar__label">{bar.event.title}</span>
            </span>
          ))}
        </div>
        <div
          className="tape__ruler"
          style={{ "--days": range.days } as CSSProperties}
        >
          {monthTicks(range).map((tick) => (
            <span
              key={tick.label}
              className="tape__month"
              style={{ left: `${tick.left}%` }}
            >
              {tick.label}
            </span>
          ))}
        </div>
        {todayLeft !== null && (
          <span
            className="tape__today"
            style={{ left: `${todayLeft}%`, "--x": todayLeft } as CSSProperties}
          >
            <span>Today</span>
          </span>
        )}
      </div>

      <ol className="deadlines" aria-label="Upcoming dates">
        {upcoming.map((item) => {
          const { event, status } = item;
          return (
            <li
              key={event.id}
              className={`deadline deadline--${event.kind} deadline--${status.state}${isUrgent(item) ? " deadline--urgent" : ""}`}
            >
              <div className="deadline__date" aria-hidden="true">
                {event.start === null ? (
                  <strong>?</strong>
                ) : (
                  <>
                    <strong>{toDate(event.start).getUTCDate()}</strong>
                    <span>
                      {new Intl.DateTimeFormat("en", {
                        month: "short",
                        timeZone: "UTC",
                      }).format(toDate(event.start))}
                    </span>
                  </>
                )}
              </div>
              <div className="deadline__body">
                <span className="deadline__title">
                  {event.title}
                  {typeof event.amount === "number" && (
                    <span className="deadline__amount">
                      {" "}
                      · {euro.format(event.amount)}
                    </span>
                  )}
                </span>
                <span className="deadline__status">
                  {event.start === null
                    ? "Not announced yet"
                    : `${listPhrase(item)} · ${shortDate.format(toDate(event.start))}${event.end ? ` – ${shortDate.format(toDate(event.end))}` : ""}`}
                </span>
                {event.note && (
                  <span className="deadline__note">{event.note}</span>
                )}
                <a
                  className="deadline__source"
                  href={event.source.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Source: {event.source.label}
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
              </div>
            </li>
          );
        })}
      </ol>

      <p className="panel__hint timeline__note">
        {office
          ? `Exam dates from the ${EXAM_OFFICES[office].description}. ${BINDING_NOTE}`
          : "Choose your exam office to add your exam registration and exam period."}
      </p>
    </section>
  );
}
