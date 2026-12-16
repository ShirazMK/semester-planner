/** Where a module stands in your studies. */
export type ModuleStatus = "planned" | "in-progress" | "passed";

export const STATUSES: readonly ModuleStatus[] = [
  "planned",
  "in-progress",
  "passed",
];

export const STATUS_LABELS: Record<ModuleStatus, string> = {
  planned: "Planned",
  "in-progress": "In progress",
  passed: "Passed",
};

/** One module (course) in the degree. */
export interface Module {
  id: string;
  name: string;
  /** Credit points, e.g. 5 or 7.5 */
  ects: number;
  /** Semester number, 1 to 12 */
  semester: number;
  status: ModuleStatus;
  /** German grade scale, 1.0 (best) to 5.0 (failed). Only meaningful when passed. */
  grade?: number;
  /** Exam day as an ISO date, e.g. "2027-02-14" */
  examDate?: string;
  /** Registered for the exam in TUconnect. Only for modules not passed yet. */
  registered?: boolean;
  /** Days to study before the exam, 1 to 60; 14 when not set (#64) */
  studyDays?: number;
}

/** A module before it has an id, e.g. the result of the form. */
export type ModuleInput = Omit<Module, "id">;
