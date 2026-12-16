import type { CSSProperties } from "react";
import { useToday } from "../hooks/useToday";
import { brickColor } from "../lib/colors";
import { TERMS, type ExamOfficeId } from "../data/tuBraunschweig";
import {
  registrationClosingSoon,
  registrationDeadline,
} from "../lib/checklist";
import { upcomingExams } from "../lib/stats";
import {
  STUDY_DAY_CHOICES,
  studyDays,
  studyLine,
  studyPlan,
} from "../lib/study";
import type { Module } from "../types";

interface ExamTicketsProps {
  modules: Module[];
  /** How many exams to show */
  limit?: number;
  /** For the registration deadline; unknown without it */
  office?: ExamOfficeId | null;
  /** Changes how many days to study for an exam (#64) */
  onStudyDaysChange?: (module: Module, days: number) => void;
}

const shortDate = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const dateFormat = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function daysText(days: number) {
  if (days === 0) return { number: "!", unit: "today" };
  if (days === 1) return { number: "1", unit: "day" };
  return { number: String(days), unit: "days" };
}

/** Upcoming exams as tickets, soonest first. */
export function ExamTickets({
  modules,
  limit = 5,
  office = null,
  onStudyDaysChange,
}: ExamTicketsProps) {
  const today = useToday();
  const deadline = registrationDeadline(TERMS, office, today);
  const closingSoon = registrationClosingSoon(deadline);
  const closes = deadline
    ? shortDate.format(
        new Date(`${deadline.event.end ?? deadline.event.start}T00:00:00Z`),
      )
    : null;
  const exams = upcomingExams(modules, today);
  const shown = exams.slice(0, limit);

  return (
    <section className="panel" aria-labelledby="exams-title">
      <div className="panel__header">
        <h2 className="panel__title" id="exams-title">
          Next exams
        </h2>
        {exams.length > limit && (
          <span className="panel__hint">+{exams.length - limit} more</span>
        )}
      </div>

      {shown.length === 0 ? (
        <div className="no-exams">
          <strong aria-hidden="true">☀</strong>
          <span>
            No upcoming exams. Add an exam date to a module to start the
            countdown.
          </span>
        </div>
      ) : (
        <ol className="tickets">
          {shown.map(({ module, daysLeft }) => {
            const { number, unit } = daysText(daysLeft);
            const date = dateFormat.format(
              new Date(`${module.examDate}T00:00:00`),
            );
            const urgent = !module.registered && closingSoon;
            const plan = studyPlan(module, today);
            const study = plan
              ? studyLine(
                  plan,
                  shortDate.format(new Date(`${plan.start}T00:00:00Z`)),
                )
              : null;
            const registration = module.registered
              ? "Registered"
              : urgent
                ? `Register by ${closes}`
                : "Not registered yet";
            return (
              <li
                key={module.id}
                className={`ticket-wrap${urgent ? " ticket-wrap--urgent" : ""}`}
                style={
                  {
                    "--c": `var(--${brickColor(module.name)})`,
                  } as CSSProperties
                }
              >
                <article
                  className="ticket"
                  aria-label={`${module.name}: ${daysLeft === 0 ? "today" : `in ${daysLeft} ${unit}`}, ${date}. ${registration}.${study ? ` ${study}.` : ""}`}
                >
                  <div className="ticket__days" aria-hidden="true">
                    <span className="ticket__number">{number}</span>
                    <span className="ticket__unit">{unit}</span>
                  </div>
                  <div className="ticket__info">
                    {daysLeft <= 7 && (
                      <span className="ticket__soon">This week</span>
                    )}
                    <span className="ticket__name">{module.name}</span>
                    <span className="ticket__date">{date}</span>
                    <span
                      className={`ticket__reg ticket__reg--${module.registered ? "done" : urgent ? "urgent" : "open"}`}
                      aria-hidden="true"
                    >
                      {module.registered && "✓ "}
                      {registration}
                    </span>
                    {plan && study && (
                      <div
                        className={`ticket__study ticket__study--${plan.finalStretch ? "final" : plan.phase}`}
                      >
                        <span className="ticket__study-line">{study}</span>
                        {plan.phase !== "before" && (
                          <span
                            className="ticket__bar"
                            role="progressbar"
                            aria-label={`${module.name} study days`}
                            aria-valuemin={0}
                            aria-valuemax={plan.total}
                            aria-valuenow={Math.max(0, plan.day - 1)}
                          >
                            <span
                              style={{
                                width: `${Math.round(plan.progress * 100)}%`,
                              }}
                            />
                          </span>
                        )}
                        {onStudyDaysChange && (
                          <label className="ticket__study-days">
                            Study
                            <select
                              id={`study-days-${module.id}`}
                              name={`study-days-${module.id}`}
                              aria-label={`Days to study for ${module.name}`}
                              value={studyDays(module)}
                              onChange={(e) =>
                                onStudyDaysChange(
                                  module,
                                  Number(e.target.value),
                                )
                              }
                            >
                              {STUDY_DAY_CHOICES.map((d) => (
                                <option key={d} value={d}>
                                  {d} days
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
