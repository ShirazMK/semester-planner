import { describe, expect, it } from "vitest";
import type { Module } from "../types";
import {
  balancePlan,
  firstOpenSemester,
  loadAfter,
  standardSemesters,
  studyPeriodHint,
} from "./planner";

let n = 0;
const mod = (
  semester: number,
  ects: number,
  status: Module["status"] = "planned",
  name = `M${++n}`,
): Module => ({ id: name, name, ects, semester, status });

describe("firstOpenSemester", () => {
  it("is the semester after the last one with a module in progress or passed", () => {
    expect(
      firstOpenSemester([mod(1, 5, "passed"), mod(3, 5, "in-progress")]),
    ).toBe(4);
    expect(firstOpenSemester([mod(2, 5, "passed")])).toBe(3);
    expect(firstOpenSemester([mod(4, 5)])).toBe(1);
  });
});

describe("balancePlan", () => {
  it("moves planned modules out of a heavy semester into the next with room", () => {
    const modules = [
      mod(1, 30, "in-progress", "Now"),
      mod(2, 20, "planned", "A"),
      mod(2, 15, "planned", "B"),
      mod(2, 10, "planned", "C"),
    ];
    // A and C fit 30 in semester 2, B goes to 3
    expect(
      balancePlan(modules).map((m) => [m.module.name, m.from, m.to]),
    ).toEqual([["B", 2, 3]]);
  });

  it("never moves passed or in-progress modules, nor planned ones into the past", () => {
    const modules = [
      mod(1, 10, "passed", "Old"),
      mod(2, 6, "in-progress", "Now"),
      mod(5, 6, "planned", "Later"),
    ];
    // Semesters 1 and 2 have room, but they are over or running: Later comes forward to 3
    expect(
      balancePlan(modules).map((m) => [m.module.name, m.from, m.to]),
    ).toEqual([["Later", 5, 3]]);
  });

  it("keeps the order: a later module never lands before an earlier one", () => {
    const modules = [
      mod(1, 25, "in-progress", "Now"),
      mod(2, 28, "planned", "Big"),
      mod(3, 4, "planned", "Small"),
      mod(3, 30, "planned", "Full"),
    ];
    // Small would fit next to Big in semester 2, but it was planned after it.
    // Bigger modules are placed first: Full fills semester 3, Small moves on
    expect(
      balancePlan(modules).map((m) => [m.module.name, m.from, m.to]),
    ).toEqual([["Small", 3, 4]]);
  });

  it("changes nothing in a balanced plan", () => {
    const modules = [mod(1, 30, "in-progress"), mod(2, 30), mod(3, 15)];
    expect(balancePlan(modules)).toEqual([]);
  });
});

describe("loadAfter", () => {
  it("adds up the ECTS per semester after the moves", () => {
    const modules = [mod(1, 30, "in-progress"), mod(1, 10)];
    // The planned module in the running semester moves to the next one
    const moves = balancePlan(modules);
    expect([...loadAfter(modules, moves)]).toEqual([
      [1, 30],
      [2, 10],
    ]);
  });
});

describe("study period", () => {
  it("is target / 30 semesters", () => {
    expect(standardSemesters(180)).toBe(6);
    expect(standardSemesters(210)).toBe(7);
  });
  it("hints only when the plan runs past it", () => {
    expect(studyPeriodHint([mod(6, 5)], 180)).toBeNull();
    expect(studyPeriodHint([mod(8, 5)], 180)).toMatch(
      /^Your plan runs to semester 8, 2 semesters past the standard period of 6 for 180 ECTS/,
    );
  });
});
