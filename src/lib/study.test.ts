import { describe, expect, it } from "vitest";
import type { Module } from "../types";
import { studyLine, studyPlan } from "./study";

const exam = (extra: Partial<Module> = {}): Module => ({
  id: "a",
  name: "Databases",
  ects: 6,
  semester: 3,
  status: "in-progress",
  examDate: "2027-01-20",
  ...extra,
});

describe("studyPlan", () => {
  it("counts down to the first study day, 14 days before by default", () => {
    const plan = studyPlan(exam(), "2027-01-01")!;
    expect(plan).toMatchObject({
      start: "2027-01-06",
      phase: "before",
      startsIn: 5,
    });
    expect(studyLine(plan, "Wed 6 Jan")).toBe(
      "Start studying in 5 days · Wed 6 Jan",
    );
    expect(studyLine(studyPlan(exam(), "2027-01-05")!, "")).toBe(
      "Start studying tomorrow",
    );
  });

  it("counts the study days and their progress", () => {
    const first = studyPlan(exam(), "2027-01-06")!;
    expect(first).toMatchObject({ phase: "studying", day: 1, progress: 0 });
    const plan = studyPlan(exam({ studyDays: 10 }), "2027-01-15")!;
    expect(plan).toMatchObject({ phase: "studying", day: 6, total: 10 });
    expect(plan.progress).toBeCloseTo(0.5);
    expect(studyLine(plan, "")).toBe("Study day 6 of 10");
  });

  it("marks the final stretch and the exam day", () => {
    const plan = studyPlan(exam(), "2027-01-17")!;
    expect(plan.finalStretch).toBe(true);
    expect(studyLine(plan, "")).toBe("Final stretch · study day 12 of 14");
    expect(studyLine(studyPlan(exam(), "2027-01-20")!, "")).toBe(
      "Exam day: you are ready",
    );
  });

  it("has nothing for passed modules, past exams or no exam date", () => {
    expect(
      studyPlan(exam({ status: "passed", grade: 2 }), "2027-01-10"),
    ).toBeNull();
    expect(studyPlan(exam(), "2027-01-21")).toBeNull();
    expect(studyPlan(exam({ examDate: undefined }), "2027-01-10")).toBeNull();
  });
});
