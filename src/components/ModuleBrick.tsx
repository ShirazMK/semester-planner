import { needsRegistration } from "../lib/checklist";
import { brickColor } from "../lib/colors";
import { STATUS_LABELS, type Module } from "../types";

interface ModuleBrickProps {
  module: Module;
  onEdit: (module: Module) => void;
  onDelete: (module: Module) => void;
  /** Move to another semester: by dragging, or Alt + ↑/↓ (#62) */
  onMove?: (module: Module, semester: number) => void;
  onDragStart?: (module: Module) => void;
  onDragEnd?: () => void;
  /** A cancelled session nobody has looked at yet: a missing brick */
  gap?: boolean;
}

const dateFormat = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
});

/** A module drawn as a brick: its width follows its ECTS, its texture its status. */
export function ModuleBrick({
  module,
  onEdit,
  onDelete,
  onMove,
  onDragStart,
  onDragEnd,
  gap = false,
}: ModuleBrickProps) {
  const color = brickColor(module.name);
  const exam = needsRegistration(module);
  const registration = exam
    ? module.registered
      ? "registered for the exam"
      : "not registered for the exam yet"
    : null;
  const details = [
    `${module.ects} ECTS`,
    STATUS_LABELS[module.status],
    registration,
    gap ? "a session was cancelled, see the site notice" : null,
    module.grade !== undefined ? `grade ${module.grade.toFixed(1)}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <li
      className={`brick brick--${module.status} brick--${color}${gap ? " brick--gap" : ""}`}
      style={{ ["--span" as string]: Math.max(1, Math.round(module.ects)) }}
      draggable={onMove !== undefined}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", module.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart?.(module);
      }}
      onDragEnd={onDragEnd}
    >
      <button
        type="button"
        className="brick__main"
        data-brick={module.id}
        onClick={() => onEdit(module)}
        onKeyDown={(e) => {
          if (!onMove || !e.altKey) return;
          const step = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
          const to = module.semester + step;
          if (step === 0 || to < 1 || to > 12) return;
          e.preventDefault();
          onMove(module, to);
        }}
        aria-keyshortcuts={onMove ? "Alt+ArrowUp Alt+ArrowDown" : undefined}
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
        {exam && (
          <span
            className={`brick__reg${module.registered ? " brick__reg--done" : ""}`}
            aria-hidden="true"
            title={module.registered ? "Registered" : "Not registered yet"}
          >
            {module.registered ? "✓" : ""}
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
