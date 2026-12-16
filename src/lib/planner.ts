import type { Module } from "../types";
import { sumEcts } from "./stats";

/** A normal full-time semester */
export const SEMESTER_ECTS = 30;
export const MAX_SEMESTER = 12;

export interface Move {
  module: Module;
  from: number;
  to: number;
}

/**
 * The first semester planned modules may go to: the one after the semester
 * you are in (the last with a module in progress or passed). The current
 * semester is already running, so nothing new is moved into it.
 */
export function firstOpenSemester(modules: Module[]): number {
  const last = Math.max(
    0,
    ...modules.filter((m) => m.status !== "planned").map((m) => m.semester),
  );
  return Math.min(MAX_SEMESTER, last + 1);
}

/**
 * Spreads the planned modules so each semester is close to 30 ECTS. Passed
 * and in-progress modules never move, and nothing moves into the semester you
 * are in or before it. Modules keep their order: they are
 * placed one by one, in the order they were planned, into the first semester
 * with room. Returns only the modules that move.
 */
export function balancePlan(modules: Module[]): Move[] {
  const from = firstOpenSemester(modules);
  const load = new Map<number, number>();
  for (const m of modules)
    if (m.status !== "planned")
      load.set(m.semester, (load.get(m.semester) ?? 0) + m.ects);

  const planned = modules
    .filter((m) => m.status === "planned")
    .sort(
      (a, b) =>
        a.semester - b.semester ||
        b.ects - a.ects ||
        a.name.localeCompare(b.name),
    );

  const moves: Move[] = [];
  // Modules planned for a later semester never go before earlier-planned ones
  let earliest = from;
  let groupStart = from;
  let group = planned[0]?.semester;
  for (const m of planned) {
    if (m.semester !== group) {
      group = m.semester;
      groupStart = earliest;
    }
    let to = groupStart;
    // A tiny tolerance for 7.5 + 7.5 + … adding up to 30.000001
    while (
      to < MAX_SEMESTER &&
      (load.get(to) ?? 0) + m.ects > SEMESTER_ECTS + 1e-9 &&
      (load.get(to) ?? 0) > 0
    )
      to++;
    load.set(to, (load.get(to) ?? 0) + m.ects);
    earliest = Math.max(earliest, to);
    if (to !== m.semester) moves.push({ module: m, from: m.semester, to });
  }
  return moves;
}

/** The standard period of study: semesters of 30 ECTS for the target. */
export function standardSemesters(target: number): number {
  return Math.max(1, Math.ceil(target / SEMESTER_ECTS));
}

/** A calm sentence when the plan runs past the standard period, or null. */
export function studyPeriodHint(
  modules: Module[],
  target: number,
): string | null {
  if (modules.length === 0) return null;
  const last = Math.max(...modules.map((m) => m.semester));
  const standard = standardSemesters(target);
  if (last <= standard) return null;
  const extra = last - standard;
  return `Your plan runs to semester ${last}, ${extra} ${extra === 1 ? "semester" : "semesters"} past the standard period of ${standard} for ${target} ECTS (Regelstudienzeit). That can matter for BAföG and fees, so check with your student advice service.`;
}

/** ECTS per semester after the moves, for the proposal. */
export function loadAfter(
  modules: Module[],
  moves: Move[],
): Map<number, number> {
  const to = new Map(moves.map((m) => [m.module.id, m.to]));
  const bySemester = new Map<number, Module[]>();
  for (const m of modules) {
    const s = to.get(m.id) ?? m.semester;
    bySemester.set(s, [...(bySemester.get(s) ?? []), m]);
  }
  return new Map(
    [...bySemester.entries()]
      .sort(([a], [b]) => a - b)
      .map(([s, list]) => [s, sumEcts(list)]),
  );
}
