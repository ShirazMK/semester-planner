import type { Module } from "../types";

/** The grades German exam offices give, best first. */
export const GRADE_STEPS = [
  1.0, 1.3, 1.7, 2.0, 2.3, 2.7, 3.0, 3.3, 3.7, 4.0,
] as const;

/** Grades tried for modules not passed yet, by module id. */
export type Tries = Record<string, number>;

/** Modules a grade can still be tried for. */
export function openModules(modules: Module[]): Module[] {
  return modules.filter((m) => m.status !== "passed");
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * The ECTS-weighted average if the tried grades came true: passed modules with
 * a grade, plus every open module that has a tried grade.
 */
export function simulatedAverage(
  modules: Module[],
  tries: Tries,
): number | null {
  let ects = 0;
  let total = 0;
  for (const m of modules) {
    const grade = m.status === "passed" ? m.grade : (tries[m.id] ?? undefined);
    if (grade === undefined) continue;
    ects += m.ects;
    total += grade * m.ects;
  }
  return ects === 0 ? null : round2(total / ects);
}

export type Needed =
  /** No open modules: the average is what it is */
  | { kind: "nothing-left"; average: number | null }
  /** Even 4.0 everywhere keeps the target */
  | { kind: "safe" }
  /** Would need better than 1.0 */
  | { kind: "out-of-reach"; best: number }
  /** Average needed over the open modules, and the grade step that gets there */
  | { kind: "needed"; average: number; step: number };

/**
 * What average the open modules need for the whole degree to reach the target
 * (lower is better). Tried grades are not used: this answers "what do I need".
 */
export function neededAverage(modules: Module[], target: number): Needed {
  const passed = modules.filter(
    (m) => m.status === "passed" && m.grade !== undefined,
  );
  const open = openModules(modules);
  const doneEcts = passed.reduce((s, m) => s + m.ects, 0);
  const doneSum = passed.reduce((s, m) => s + m.grade! * m.ects, 0);
  const openEcts = open.reduce((s, m) => s + m.ects, 0);
  if (openEcts === 0)
    return {
      kind: "nothing-left",
      average: doneEcts === 0 ? null : round2(doneSum / doneEcts),
    };

  const needed = (target * (doneEcts + openEcts) - doneSum) / openEcts;
  // A tiny tolerance, so 1.7 needed is not lost to floating point
  if (needed >= 4 - 1e-9) return { kind: "safe" };
  if (needed < 1 - 1e-9)
    return {
      kind: "out-of-reach",
      best: round2((doneSum + openEcts) / (doneEcts + openEcts)),
    };
  // The worst grade step that is still good enough
  const step = [...GRADE_STEPS].reverse().find((g) => g <= needed + 1e-9)!;
  return { kind: "needed", average: round2(needed), step };
}
