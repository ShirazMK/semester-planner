import type { ModuleInput } from "../types";
import type { ModuleFormValues } from "./formValues";

export type FieldErrors = Partial<Record<keyof ModuleFormValues, string>>;

export type ValidationResult =
  { ok: true; value: ModuleInput } | { ok: false; errors: FieldErrors };

export const LIMITS = {
  nameMax: 120,
  ectsMax: 60,
  semesterMin: 1,
  semesterMax: 12,
  gradeMin: 1,
  gradeMax: 5,
} as const;

/** Reads a number the way people type it, with a dot or a German comma. */
export function parseNumber(text: string): number | null {
  const trimmed = text.trim().replace(",", ".");
  if (trimmed === "") return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

/** True for a real calendar day written as YYYY-MM-DD. */
export function isIsoDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

/** Checks the raw form values and turns them into a module, or explains what is wrong. */
export function validateModule(values: ModuleFormValues): ValidationResult {
  const errors: FieldErrors = {};

  const name = values.name.trim();
  if (name === "") errors.name = "Give the module a name.";
  else if (name.length > LIMITS.nameMax)
    errors.name = `Keep the name under ${LIMITS.nameMax} characters.`;

  const ects = parseNumber(values.ects);
  if (ects === null) errors.ects = "Enter the ECTS as a number, e.g. 5.";
  else if (ects <= 0) errors.ects = "ECTS must be more than 0.";
  else if (ects > LIMITS.ectsMax)
    errors.ects = `ECTS can be at most ${LIMITS.ectsMax}.`;

  const semester = parseNumber(values.semester);
  if (
    semester === null ||
    !Number.isInteger(semester) ||
    semester < LIMITS.semesterMin ||
    semester > LIMITS.semesterMax
  )
    errors.semester = `Pick a whole semester from ${LIMITS.semesterMin} to ${LIMITS.semesterMax}.`;

  let grade: number | undefined;
  if (values.status === "passed" && values.grade.trim() !== "") {
    const parsed = parseNumber(values.grade);
    if (parsed === null || parsed < LIMITS.gradeMin || parsed > LIMITS.gradeMax)
      errors.grade = "The grade must be between 1.0 and 5.0.";
    else grade = Math.round(parsed * 10) / 10;
  }

  const examDate = values.examDate.trim();
  if (examDate !== "" && !isIsoDate(examDate))
    errors.examDate = "That is not a valid date.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      name,
      ects: ects!,
      semester: semester!,
      status: values.status,
      ...(grade !== undefined && { grade }),
      ...(examDate !== "" && { examDate }),
      // A passed module has no registration left to track
      ...(values.registered &&
        values.status !== "passed" && { registered: true }),
    },
  };
}
