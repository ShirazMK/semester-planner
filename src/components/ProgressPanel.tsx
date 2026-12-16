import { useId, useState, type CSSProperties } from "react";
import { brickColor } from "../lib/colors";
import { degreeProgress, wallCells, weightedAverage } from "../lib/stats";
import type { Module } from "../types";
import { ShareWall } from "./ShareWall";

interface ProgressPanelProps {
  modules: Module[];
  target: number;
  onTargetChange: (target: number) => void;
  today: string;
}

const formatNumber = (n: number) =>
  n.toLocaleString(undefined, { maximumFractionDigits: 1 });

/** The degree as a wall: one cell per ECTS of the target. */
export function ProgressPanel({
  modules,
  target,
  onTargetChange,
  today,
}: ProgressPanelProps) {
  const progress = degreeProgress(modules, target);
  const average = weightedAverage(modules);
  const cells = wallCells(modules, target);
  const targetId = useId();
  const [draft, setDraft] = useState(String(target));

  function commitTarget() {
    const value = Number(draft);
    if (Number.isInteger(value) && value >= 1 && value <= 400)
      onTargetChange(value);
    else setDraft(String(target));
  }

  const summary =
    `${formatNumber(progress.passed)} of ${target} ECTS passed, ` +
    `${formatNumber(progress.inProgress)} in progress, ${formatNumber(progress.planned)} planned.`;

  return (
    <section className="panel" aria-labelledby="progress-title">
      <div className="panel__header">
        <h2 className="panel__title" id="progress-title">
          Degree progress
        </h2>
        <label className="target" htmlFor={targetId}>
          Target
          <input
            id={targetId}
            inputMode="numeric"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitTarget}
            onKeyDown={(e) => e.key === "Enter" && commitTarget()}
            aria-describedby="target-unit"
          />
          <span id="target-unit">ECTS</span>
        </label>
      </div>

      <div className="stats">
        <p className="stat">
          <span className="stat__value">
            {formatNumber(progress.passed)}
            <small> / {target}</small>
          </span>
          <span className="stat__label">ECTS passed · {progress.percent}%</span>
        </p>
        <p className="stat">
          <span className="stat__value">
            {formatNumber(progress.inProgress)}
          </span>
          <span className="stat__label">ECTS in progress</span>
        </p>
        <p className="stat">
          <span className="stat__value">
            {average === null ? "–" : average.toFixed(2)}
          </span>
          <span className="stat__label">
            Grade average<span className="stat__badge">estimate</span>
          </span>
        </p>
      </div>

      <div className="wall" role="img" aria-label={summary}>
        {cells.map((cell, i) => (
          <span
            key={i}
            className={`wall__cell wall__cell--${cell.status}`}
            style={
              cell.name
                ? ({
                    "--c": `var(--${brickColor(cell.name)})`,
                    "--i": i,
                  } as CSSProperties)
                : ({ "--i": i } as CSSProperties)
            }
            title={cell.name}
          />
        ))}
      </div>

      <ul className="legend" aria-hidden="true">
        <li>
          <span className="wall__cell wall__cell--passed" /> Passed
        </li>
        <li>
          <span className="wall__cell wall__cell--in-progress" /> In progress
        </li>
        <li>
          <span className="wall__cell wall__cell--planned" /> Planned
        </li>
        <li>
          <span className="wall__cell" /> Still open · 1 cell = 1 ECTS
        </li>
      </ul>
      <div className="progress__share">
        <ShareWall modules={modules} target={target} today={today} />
      </div>
      <p className="panel__hint">
        The average is weighted by ECTS over passed modules with a grade. Your
        exam office may count it differently.
      </p>
    </section>
  );
}
