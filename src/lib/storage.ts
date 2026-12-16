import { STATUSES, type Module } from "../types";
import { isIsoDate } from "./validate";

export const MODULES_KEY = "semester-planner:modules";
export const TARGET_KEY = "semester-planner:target";
export const IMPORT_DISMISSED_KEY = "semester-planner:import-dismissed";
/** Ids of ticked checklist items */
export const CHECKLIST_KEY = "semester-planner:checklist";
/** Ids of notices filed away with "Got it" */
export const NOTICES_SEEN_KEY = "semester-planner:notices-seen";
/** Reminder settings (#60) */
export const REMINDERS_KEY = "semester-planner:reminders";
/** Ids of reminders already shown in this browser */
export const REMINDERS_SENT_KEY = "semester-planner:reminders-sent";

/** A list of strings, e.g. user ids, or an empty list. */
export function parseStringList(raw: unknown): string[] {
  return Array.isArray(raw)
    ? raw.filter((x): x is string => typeof x === "string")
    : [];
}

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
    if (m.registered === true && module.status !== "passed")
      module.registered = true;
    if (
      typeof m.studyDays === "number" &&
      Number.isInteger(m.studyDays) &&
      m.studyDays >= 1 &&
      m.studyDays <= 60
    )
      module.studyDays = m.studyDays;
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
