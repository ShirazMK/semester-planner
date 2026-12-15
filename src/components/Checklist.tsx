import { TERMS, type ExamOfficeId } from "../data/tuBraunschweig";
import { useToday } from "../hooks/useToday";
import {
  checklistItems,
  checklistWarning,
  type ChecklistItem,
} from "../lib/checklist";
import { describeStatus } from "../lib/deadlines";
import type { Module } from "../types";

interface ChecklistProps {
  modules: Module[];
  office: ExamOfficeId | null;
  done: ReadonlySet<string>;
  /** Fee items are ticked in the checklist, registrations on the module */
  onToggle: (item: ChecklistItem) => void;
  error: string | null;
}

const euro = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
});
const shortDate = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const formatDay = (iso: string) =>
  shortDate.format(new Date(`${iso}T00:00:00Z`));

/** The line under an item: when it is due and how it stands. */
function details(item: ChecklistItem): string {
  const { deadline } = item;
  const amount =
    typeof item.amount === "number" ? ` · ${euro.format(item.amount)}` : "";
  switch (item.state) {
    case "done":
      return item.kind === "fee" ? `Paid${amount}` : "Registered";
    case "unknown":
      return "Choose your exam office in the timeline to see the deadline";
    case "missed":
      return "The registration period is over. Ask your exam office what you can still do.";
  }
  const event = deadline!.event;
  const last = formatDay(event.end ?? event.start!);
  if (item.kind === "fee") {
    const days = deadline!.status.days!;
    const when =
      days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
    return `Due ${last}${amount} · ${when}`;
  }
  if (item.state === "waiting")
    return `Registration opens ${formatDay(event.start!)} and closes ${last}`;
  return `${describeStatus(deadline!)} · closes ${last}`;
}

/** A clipboard with the things only the student can do in TUconnect. */
export function Checklist({
  modules,
  office,
  done,
  onToggle,
  error,
}: ChecklistProps) {
  const today = useToday();
  const items = checklistItems(TERMS, modules, office, done, today);
  if (items.length === 0) return null;

  const open = items.filter((i) => i.state !== "done").length;
  const warning = checklistWarning(items);

  return (
    <section className="panel checklist" aria-labelledby="checklist-title">
      <span className="checklist__clip" aria-hidden="true" />
      <div className="panel__header">
        <div>
          <h2 className="panel__title" id="checklist-title">
            Before the deadlines
          </h2>
          <p className="panel__hint">Things only you can do in TUconnect</p>
        </div>
        <span
          className={`checklist__count${open === 0 ? " checklist__count--clear" : ""}`}
        >
          {open === 0 ? "All done" : `${open} to do`}
        </span>
      </div>

      <p className="checklist__warning" role="status">
        {warning}
      </p>

      <ul className="todos">
        {items.map((item) => (
          <li key={item.id} className={`todo todo--${item.state}`}>
            <label className="todo__label">
              <input
                type="checkbox"
                name={`todo-${item.id}`}
                className="todo__box"
                checked={item.state === "done"}
                onChange={() => onToggle(item)}
              />
              <span className="todo__text">
                <span className="todo__title">{item.label}</span>
                <span className="todo__details">{details(item)}</span>
              </span>
            </label>
            {item.state === "done" && (
              <span className="todo__stamp" aria-hidden="true">
                Done
              </span>
            )}
          </li>
        ))}
      </ul>

      {error && (
        <p className="form-alert" role="alert">
          {error}
        </p>
      )}

      <p className="panel__hint checklist__note">
        The planner cannot see TUconnect: tick an item once you have done it
        there.
      </p>
    </section>
  );
}
