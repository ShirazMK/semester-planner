import { useState } from "react";
import {
  GRADE_STEPS,
  neededAverage,
  openModules,
  simulatedAverage,
  type Tries,
} from "../lib/simulator";
import { weightedAverage } from "../lib/stats";
import type { Module } from "../types";

interface GradeSimulatorProps {
  modules: Module[];
}

const grade = (n: number) => n.toFixed(1);
const average = (n: number | null) => (n === null ? "–" : n.toFixed(2));

/** "What if I get a 1.7 in Databases?" and "what do I need for a 2.0?" (#61). */
export function GradeSimulator({ modules }: GradeSimulatorProps) {
  const [tries, setTries] = useState<Tries>({});
  const [target, setTarget] = useState("");
  const open = openModules(modules);
  const now = weightedAverage(modules);
  // Only tries for modules that are still open count
  const live = Object.fromEntries(
    Object.entries(tries).filter(([id]) => open.some((m) => m.id === id)),
  );
  const simulated = simulatedAverage(modules, live);
  const trying = Object.keys(live).length > 0;
  const change =
    trying && now !== null && simulated !== null
      ? Math.round((simulated - now) * 100) / 100
      : null;

  const goal = Number(target);
  const needed =
    target !== "" && goal >= 1 && goal <= 4
      ? neededAverage(modules, goal)
      : null;

  return (
    <section className="panel simulator" aria-labelledby="simulator-title">
      <div className="panel__header">
        <div>
          <h2 className="panel__title" id="simulator-title">
            Grade simulator
          </h2>
          <p className="panel__hint">
            Try grades before you get them. Nothing here is saved.
          </p>
        </div>
      </div>

      <div className="simulator__grid">
        <div>
          <h3 className="simulator__subtitle">What if…</h3>
          {open.length === 0 ? (
            <p className="panel__hint">
              Every module is passed: nothing left to try.
            </p>
          ) : (
            <ul className="simulator__list">
              {open.map((m) => (
                <li key={m.id}>
                  <label htmlFor={`try-${m.id}`}>
                    {m.name}
                    <small> · {m.ects} ECTS</small>
                  </label>
                  <select
                    id={`try-${m.id}`}
                    name={`try-${m.id}`}
                    value={live[m.id] ?? ""}
                    onChange={(e) =>
                      setTries((t) => {
                        const next = { ...t };
                        if (e.target.value === "") delete next[m.id];
                        else next[m.id] = Number(e.target.value);
                        return next;
                      })
                    }
                  >
                    <option value="">No grade</option>
                    {GRADE_STEPS.map((g) => (
                      <option key={g} value={g}>
                        {grade(g)}
                      </option>
                    ))}
                  </select>
                </li>
              ))}
            </ul>
          )}
          <p className="simulator__result" role="status">
            <span className="simulator__value">{average(simulated)}</span>
            <span>
              {trying ? "Average with these grades" : "Your average now"}
              {change !== null && change !== 0 && (
                <span
                  className={`simulator__change simulator__change--${change < 0 ? "better" : "worse"}`}
                >
                  {change < 0 ? "▼" : "▲"} {Math.abs(change).toFixed(2)}{" "}
                  {change < 0 ? "better" : "worse"}
                </span>
              )}
            </span>
          </p>
          {trying && (
            <button
              type="button"
              className="button button--ghost button--small"
              onClick={() => setTries({})}
            >
              Clear the grades
            </button>
          )}
        </div>

        <div>
          <h3 className="simulator__subtitle">What do I need?</h3>
          <label className="simulator__goal" htmlFor="simulator-target">
            I want an average of
            <select
              id="simulator-target"
              name="simulator-target"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            >
              <option value="">Choose…</option>
              {GRADE_STEPS.map((g) => (
                <option key={g} value={g}>
                  {grade(g)}
                </option>
              ))}
            </select>
            or better
          </label>
          {needed && (
            <p className="simulator__answer" role="status">
              {needed.kind === "safe" &&
                "You are safe: even a 4.0 in every open module keeps you there."}
              {needed.kind === "out-of-reach" &&
                `Out of reach, sadly: with 1.0 everywhere left you would end at ${needed.best.toFixed(2)}.`}
              {needed.kind === "nothing-left" &&
                `No open modules left: your average is ${average(needed.average)}.`}
              {needed.kind === "needed" && (
                <>
                  Your {open.length} open{" "}
                  {open.length === 1 ? "module needs" : "modules need"} an
                  average of <strong>{needed.average.toFixed(2)}</strong> or
                  better. A <strong>{grade(needed.step)}</strong> in each would
                  do it.
                </>
              )}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
