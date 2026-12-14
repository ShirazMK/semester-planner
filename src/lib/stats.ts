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
