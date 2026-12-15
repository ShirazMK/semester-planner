import type { ModuleInput, ModuleStatus } from "../types";

/** What the module form holds: raw text, exactly as typed. */
export interface ModuleFormValues {
  name: string;
  ects: string;
  semester: string;
  status: ModuleStatus;
  grade: string;
  examDate: string;
  registered: boolean;
}

export const EMPTY_FORM: ModuleFormValues = {
  name: "",
  ects: "",
  semester: "1",
  status: "planned",
  grade: "",
  examDate: "",
  registered: false,
};

export function toFormValues(input: ModuleInput): ModuleFormValues {
  return {
    name: input.name,
    ects: String(input.ects),
    semester: String(input.semester),
    status: input.status,
    grade: input.grade === undefined ? "" : input.grade.toFixed(1),
    examDate: input.examDate ?? "",
    registered: input.registered === true,
  };
}
