import type { Module } from "../types";

export interface SemesterGroup {
  semester: number;
  modules: Module[];
  ects: number;
}

const STATUS_ORDER = { passed: 0, "in-progress": 1, planned: 2 } as const;

/** Adds numbers without floating point noise like 7.5 + 2.5 = 9.999… */
export function sumEcts(modules: Module[]): number {
  return Math.round(modules.reduce((sum, m) => sum + m.ects, 0) * 10) / 10;
}

/**
 * Groups modules by semester (in order), with the ECTS of each semester.
 * Inside a semester: passed first, then in progress, then planned, then by name.
 */
export function groupBySemester(modules: Module[]): SemesterGroup[] {
  const groups = new Map<number, Module[]>();
  for (const module of modules) {
    groups.set(module.semester, [
      ...(groups.get(module.semester) ?? []),
      module,
    ]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a - b)
    .map(([semester, list]) => {
      const sorted = [...list].sort(
        (a, b) =>
          STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
          a.name.localeCompare(b.name),
      );
      return { semester, modules: sorted, ects: sumEcts(sorted) };
    });
}

export interface DegreeProgress {
  target: number;
  passed: number;
  inProgress: number;
  planned: number;
  /** Share of the target that is passed, 0 to 100 */
  percent: number;
}

/** ECTS passed, in progress and planned, against the degree target. */
export function degreeProgress(
  modules: Module[],
  target: number,
): DegreeProgress {
  const by = (status: Module["status"]) =>
    sumEcts(modules.filter((m) => m.status === status));
  const passed = by("passed");
  return {
    target,
    passed,
    inProgress: by("in-progress"),
    planned: by("planned"),
    percent:
      target > 0 ? Math.min(100, Math.round((passed / target) * 100)) : 0,
  };
}

/**
 * Grade average weighted by ECTS, over passed modules that have a grade.
 * Returns null when there is nothing to average. It is only an estimate:
 * universities may leave modules out or weight them differently.
 */
export function weightedAverage(modules: Module[]): number | null {
  const graded = modules.filter(
    (m) => m.status === "passed" && m.grade !== undefined,
  );
  const ects = graded.reduce((sum, m) => sum + m.ects, 0);
  if (ects === 0) return null;
  const total = graded.reduce((sum, m) => sum + m.grade! * m.ects, 0);
  return Math.round((total / ects) * 100) / 100;
}

export interface WallCell {
  status: Module["status"] | "empty";
  /** The module this cell belongs to, for its colour */
  name?: string;
}

/**
 * One cell per ECTS of the degree target: passed modules first, then in
 * progress, then planned, then empty cells. Fractions are spread so the
 * total always matches (7.5 + 2.5 ECTS = 10 cells).
 */
export function wallCells(modules: Module[], target: number): WallCell[] {
  const cells: WallCell[] = [];
  let running = 0;
  for (const status of ["passed", "in-progress", "planned"] as const) {
    for (const module of modules.filter((m) => m.status === status)) {
      const count = Math.round(running + module.ects) - Math.round(running);
      running += module.ects;
      for (let i = 0; i < count && cells.length < target; i++) {
        cells.push({ status, name: module.name });
      }
    }
  }
  while (cells.length < target) cells.push({ status: "empty" });
  return cells;
}

/** Today as YYYY-MM-DD in the user's time zone. */
export function todayIso(now = new Date()): string {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

/** Whole days from one ISO date to another (0 = same day), immune to DST changes. */
export function daysBetween(from: string, to: string): number {
  const ms = Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

export interface UpcomingExam {
  module: Module;
  daysLeft: number;
}

/** Exams from today on, soonest first. Past exams and passed modules are left out. */
export function upcomingExams(
  modules: Module[],
  today: string,
): UpcomingExam[] {
  return modules
    .filter((m) => m.examDate !== undefined && m.status !== "passed")
    .map((module) => ({
      module,
      daysLeft: daysBetween(today, module.examDate!),
    }))
    .filter((exam) => exam.daysLeft >= 0)
    .sort(
      (a, b) =>
        a.daysLeft - b.daysLeft || a.module.name.localeCompare(b.module.name),
    );
}
