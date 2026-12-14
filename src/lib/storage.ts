import { STATUSES, type Module } from "../types";
import { isIsoDate } from "./validate";

export const MODULES_KEY = "semester-planner:modules";
export const TARGET_KEY = "semester-planner:target";

/**
 * Turns whatever was found in storage into a clean list of modules.
 * Broken entries are skipped instead of crashing the app.
 */
export function parseModules(raw: unknown): Module[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item): Module[] => {
    if (typeof item !== "object" || item === null) return [];
    const m = item as Record<string, unknown>;
    const ok =
      typeof m.id === "string" &&
      typeof m.name === "string" &&
      m.name.trim() !== "" &&
      typeof m.ects === "number" &&
      m.ects > 0 &&
      typeof m.semester === "number" &&
      Number.isInteger(m.semester) &&
      m.semester >= 1 &&
      m.semester <= 12 &&
      STATUSES.includes(m.status as Module["status"]);
    if (!ok) return [];
    const module: Module = {
      id: m.id as string,
      name: m.name as string,
      ects: m.ects as number,
      semester: m.semester as number,
      status: m.status as Module["status"],
    };
    if (typeof m.grade === "number" && m.grade >= 1 && m.grade <= 5)
      module.grade = m.grade;
    if (typeof m.examDate === "string" && isIsoDate(m.examDate))
      module.examDate = m.examDate;
    return [module];
  });
}

/** Accepts a degree target between 1 and 400 ECTS, otherwise falls back to 180. */
export function parseTarget(raw: unknown): number {
  return typeof raw === "number" &&
    Number.isFinite(raw) &&
    raw >= 1 &&
    raw <= 400
    ? Math.round(raw)
    : 180;
}
