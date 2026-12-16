import type { Module } from "../types";
import { addDays } from "./reminders";
import { daysBetween } from "./stats";

export const DEFAULT_STUDY_DAYS = 14;
export const STUDY_DAY_CHOICES = [3, 7, 10, 14, 21, 28] as const;
/** The last days before an exam, when a ticket asks for full focus */
export const FINAL_STRETCH_DAYS = 3;

export interface StudyPlan {
  /** First study day, YYYY-MM-DD */
  start: string;
  total: number;
  /** "before": not started yet; "studying": in the study days; "exam": exam day */
  phase: "before" | "studying" | "exam";
  /** Days until the first study day (before) */
  startsIn: number;
  /** Which study day today is, 1 to total (studying) */
  day: number;
  /** Share of the study days behind you, 0 to 1 */
  progress: number;
  /** Studying, and the exam is at most 3 days away */
  finalStretch: boolean;
}

export function studyDays(module: Module): number {
  return module.studyDays ?? DEFAULT_STUDY_DAYS;
}

/** Where a module's study time stands today, or null without an exam ahead. */
export function studyPlan(module: Module, today: string): StudyPlan | null {
  if (!module.examDate || module.status === "passed") return null;
  const left = daysBetween(today, module.examDate);
  if (left < 0) return null;
  const total = studyDays(module);
  const start = addDays(module.examDate, -total);
  if (left === 0)
    return {
      start,
      total,
      phase: "exam",
      startsIn: 0,
      day: total,
      progress: 1,
      finalStretch: true,
    };
  const startsIn = daysBetween(today, start);
  if (startsIn > 0)
    return {
      start,
      total,
      phase: "before",
      startsIn,
      day: 0,
      progress: 0,
      finalStretch: false,
    };
  // A plan made late counts from its first day, even if that has passed
  const day = Math.min(total, total - left + 1);
  return {
    start,
    total,
    phase: "studying",
    startsIn: 0,
    day,
    progress: (day - 1) / total,
    finalStretch: left <= FINAL_STRETCH_DAYS,
  };
}

/** One short line for the ticket. */
export function studyLine(plan: StudyPlan, startDate: string): string {
  if (plan.phase === "exam") return "Exam day: you are ready";
  if (plan.phase === "before")
    return plan.startsIn === 1
      ? "Start studying tomorrow"
      : `Start studying in ${plan.startsIn} days · ${startDate}`;
  if (plan.finalStretch)
    return `Final stretch · study day ${plan.day} of ${plan.total}`;
  return `Study day ${plan.day} of ${plan.total}`;
}
