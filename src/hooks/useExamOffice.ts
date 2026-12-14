import { EXAM_OFFICES, type ExamOfficeId } from "../data/tuBraunschweig";
import { useLocalStorage } from "./useLocalStorage";

export const EXAM_OFFICE_KEY = "semester-planner:exam-office";

function parseOffice(raw: unknown): ExamOfficeId | null {
  return typeof raw === "string" && raw in EXAM_OFFICES
    ? (raw as ExamOfficeId)
    : null;
}

/** The student's exam office, remembered in this browser. */
export function useExamOffice() {
  const [office, setOffice] = useLocalStorage<ExamOfficeId | null>(
    EXAM_OFFICE_KEY,
    null,
    parseOffice,
  );
  return [office, setOffice] as const;
}
