import { brickColor } from "../lib/colors";
import { STATUS_LABELS, type Module } from "../types";

interface ModuleBrickProps {
  module: Module;
  onEdit: (module: Module) => void;
  onDelete: (module: Module) => void;
}

const dateFormat = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
});

/** A module drawn as a brick: its width follows its ECTS, its texture its status. */
export function ModuleBrick({ module, onEdit, onDelete }: ModuleBrickProps) {
  const color = brickColor(module.name);
  const details = [
    `${module.ects} ECTS`,
    STATUS_LABELS[module.status],
    module.grade !== undefined ? `grade ${module.grade.toFixed(1)}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <li
      className={`brick brick--${module.status} brick--${color}`}
      style={{ ["--span" as string]: Math.max(1, Math.round(module.ects)) }}
    >
      <button
        type="button"
        className="brick__main"
        onClick={() => onEdit(module)}
        aria-label={`Edit ${module.name} (${details})`}
        title={module.name}
      >
        <span className="brick__name">{module.name}</span>
        <span className="brick__meta">
          <span className="brick__ects">{module.ects} ECTS</span>
          {module.examDate && module.status !== "passed" && (
            <span className="brick__exam">
              ✎ {dateFormat.format(new Date(`${module.examDate}T00:00:00`))}
            </span>
          )}
        </span>
        {module.grade !== undefined && module.status === "passed" && (
          <span className="brick__grade" aria-hidden="true">
            {module.grade.toFixed(1)}
          </span>
        )}
        <span className="visually-hidden">{STATUS_LABELS[module.status]}</span>
      </button>
      <button
        type="button"
        className="brick__delete"
        onClick={() => onDelete(module)}
        aria-label={`Delete ${module.name}`}
        title="Delete"
      >
        ✕
      </button>
    </li>
  );
}
