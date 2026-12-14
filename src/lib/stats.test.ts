import { describe, expect, it } from "vitest";
import type { Module } from "../types";
import {
  daysBetween,
  degreeProgress,
  groupBySemester,
  sumEcts,
  todayIso,
  upcomingExams,
  wallCells,
  weightedAverage,
} from "./stats";

let next = 0;
function mod(values: Partial<Module>): Module {
  next += 1;
  return {
    id: `m${next}`,
    name: `Module ${next}`,
    ects: 5,
    semester: 1,
    status: "planned",
    ...values,
  };
}

describe("sumEcts", () => {
  it("adds without floating point noise", () => {
    expect(
      sumEcts([mod({ ects: 7.5 }), mod({ ects: 2.5 }), mod({ ects: 0.1 })]),
    ).toBe(10.1);
  });
});

describe("groupBySemester", () => {
  it("groups by semester in order with ECTS per semester", () => {
    const groups = groupBySemester([
      mod({ semester: 3, ects: 6 }),
      mod({ semester: 1, ects: 5 }),
      mod({ semester: 1, ects: 10 }),
    ]);
    expect(groups.map((g) => [g.semester, g.ects, g.modules.length])).toEqual([
      [1, 15, 2],
      [3, 6, 1],
    ]);
  });

  it("sorts passed, then in progress, then planned, then by name", () => {
    const groups = groupBySemester([
      mod({ name: "B", status: "planned" }),
      mod({ name: "Z", status: "passed" }),
      mod({ name: "A", status: "planned" }),
      mod({ name: "M", status: "in-progress" }),
    ]);
    expect(groups[0].modules.map((m) => m.name)).toEqual(["Z", "M", "A", "B"]);
  });

  it("returns nothing for no modules", () => {
    expect(groupBySemester([])).toEqual([]);
  });
});

describe("degreeProgress", () => {
  it("adds ECTS by status against the target", () => {
    const progress = degreeProgress(
      [
        mod({ ects: 30, status: "passed" }),
        mod({ ects: 15, status: "passed" }),
        mod({ ects: 10, status: "in-progress" }),
        mod({ ects: 5, status: "planned" }),
      ],
      180,
    );
    expect(progress).toEqual({
      target: 180,
      passed: 45,
      inProgress: 10,
      planned: 5,
      percent: 25,
    });
  });

  it("never goes over 100 percent", () => {
    expect(
      degreeProgress([mod({ ects: 200, status: "passed" })], 180).percent,
    ).toBe(100);
  });
});

describe("weightedAverage", () => {
  it("weights grades by ECTS", () => {
    const average = weightedAverage([
      mod({ ects: 10, status: "passed", grade: 1.0 }),
      mod({ ects: 5, status: "passed", grade: 2.5 }),
    ]);
    expect(average).toBe(1.5);
  });

  it("ignores modules without a grade or not passed", () => {
    const average = weightedAverage([
      mod({ ects: 5, status: "passed", grade: 2.0 }),
      mod({ ects: 5, status: "passed" }),
      mod({ ects: 5, status: "planned", grade: 5.0 }),
    ]);
    expect(average).toBe(2);
  });

  it("returns null when nothing is graded", () => {
    expect(weightedAverage([mod({ status: "in-progress" })])).toBeNull();
  });
});

describe("wallCells", () => {
  it("has one cell per ECTS of the target, in status order", () => {
    const cells = wallCells(
      [mod({ ects: 2, status: "planned" }), mod({ ects: 3, status: "passed" })],
      8,
    );
    expect(cells.map((c) => c.status)).toEqual([
      "passed",
      "passed",
      "passed",
      "planned",
      "planned",
      "empty",
      "empty",
      "empty",
    ]);
  });

  it("spreads fractions so the total matches", () => {
    const cells = wallCells(
      [
        mod({ ects: 7.5, status: "passed" }),
        mod({ ects: 2.5, status: "passed" }),
      ],
      10,
    );
    expect(cells.filter((c) => c.status === "passed")).toHaveLength(10);
  });

  it("stops at the target", () => {
    expect(wallCells([mod({ ects: 50, status: "passed" })], 30)).toHaveLength(
      30,
    );
  });
});

describe("daysBetween", () => {
  it("counts whole days, also across a DST change", () => {
    expect(daysBetween("2027-03-27", "2027-03-29")).toBe(2);
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
    expect(daysBetween("2027-01-05", "2027-01-05")).toBe(0);
  });
});

describe("todayIso", () => {
  it("formats a date as YYYY-MM-DD", () => {
    expect(todayIso(new Date(2027, 1, 3, 23, 30))).toBe("2027-02-03");
  });
});

describe("upcomingExams", () => {
  const today = "2027-01-10";

  it("sorts by date with the days left and hides past exams", () => {
    const exams = upcomingExams(
      [
        mod({ name: "Later", examDate: "2027-02-01" }),
        mod({ name: "Past", examDate: "2027-01-09" }),
        mod({ name: "Today", examDate: "2027-01-10" }),
        mod({ name: "No date" }),
      ],
      today,
    );
    expect(exams.map((e) => [e.module.name, e.daysLeft])).toEqual([
      ["Today", 0],
      ["Later", 22],
    ]);
  });

  it("leaves out modules that are already passed", () => {
    expect(
      upcomingExams([mod({ status: "passed", examDate: "2027-02-01" })], today),
    ).toEqual([]);
  });
});
