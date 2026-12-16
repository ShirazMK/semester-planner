import { loadAfter, SEMESTER_ECTS, type Move } from "../lib/planner";
import type { Module } from "../types";
import { Dialog } from "./Dialog";

interface BalanceDialogProps {
  open: boolean;
  modules: Module[];
  moves: Move[];
  onApply: () => void;
  onCancel: () => void;
}

/** Shows what "Balance my plan" would change, before anything changes (#62). */
export function BalanceDialog({
  open,
  modules,
  moves,
  onApply,
  onCancel,
}: BalanceDialogProps) {
  const after = loadAfter(modules, moves);
  return (
    <Dialog open={open} title="Balance my plan" onClose={onCancel}>
      {moves.length === 0 ? (
        <p className="dialog__message">
          Your planned modules already fit about {SEMESTER_ECTS} ECTS per
          semester. Nothing to move.
        </p>
      ) : (
        <>
          <p className="dialog__message">
            Planned modules move so each semester is close to {SEMESTER_ECTS}{" "}
            ECTS. Passed and in-progress modules stay where they are, and
            nothing moves into the semester you are in.
          </p>
          <ul className="balance__moves">
            {moves.map((m) => (
              <li key={m.module.id}>
                <strong>{m.module.name}</strong>
                <span>
                  Semester {m.from} → {m.to}
                </span>
              </li>
            ))}
          </ul>
          <p className="balance__after">
            After:{" "}
            {[...after]
              .map(([semester, ects]) => `S${semester} ${ects}`)
              .join(" · ")}{" "}
            ECTS
          </p>
        </>
      )}
      <div className="form__actions">
        <button
          type="button"
          className="button button--ghost"
          onClick={onCancel}
          data-autofocus={moves.length === 0 ? true : undefined}
        >
          {moves.length === 0 ? "Close" : "Cancel"}
        </button>
        {moves.length > 0 && (
          <button
            type="button"
            className="button button--primary"
            onClick={onApply}
            data-autofocus
          >
            Move {moves.length} {moves.length === 1 ? "module" : "modules"}
          </button>
        )}
      </div>
    </Dialog>
  );
}
