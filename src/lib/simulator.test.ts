import { describe, expect, it } from "vitest";
import type { Module } from "../types";
import {
  GRADE_STEPS,
  neededAverage,
  openModules,
  simulatedAverage,
} from "./simulator";

const mod = (id: string, extra: Partial<Module> = {}): Module => ({
  id,
  name: id,
  ects: 10,
  semester: 1,
  status: "planned",
  ...extra,
});

const passed = [
  mod("a", { status: "passed", grade: 1.3 }),
  mod("b", { status: "passed", grade: 2.3 }),
];
const open = [mod("c", { status: "in-progress" }), mod("d")];

describe("openModules", () => {
  it("leaves out passed modules", () => {
    expect(openModules([...passed, ...open]).map((m) => m.id)).toEqual([
      "c",
      "d",
    ]);
  });
});

describe("simulatedAverage", () => {
  it("is the real average without tries", () => {
    expect(simulatedAverage([...passed, ...open], {})).toBe(1.8);
  });

  it("weights tried grades by ECTS", () => {
    const modules = [...passed, mod("c", { ects: 20 })];
    expect(simulatedAverage(modules, { c: 1.0 })).toBe(1.4);
  });

  it("ignores tries for passed modules and is null with nothing to average", () => {
    expect(simulatedAverage(passed, { a: 4.0 })).toBe(1.8);
    expect(simulatedAverage(open, {})).toBeNull();
  });
});

describe("neededAverage", () => {
  const all = [...passed, ...open];

  it("works out the average the open modules need", () => {
    // 1.8 on 20 ECTS so far; 1.5 overall over 40 ECTS needs 1.2 on the rest
    expect(neededAverage(all, 1.5)).toEqual({
      kind: "needed",
      average: 1.2,
      step: 1.0,
    });
    // 2.0 overall needs 2.2: a 2.0 everywhere is enough
    expect(neededAverage(all, 2.0)).toEqual({
      kind: "needed",
      average: 2.2,
      step: 2.0,
    });
  });

  it("finds an exact step without floating point trouble", () => {
    expect(neededAverage([mod("x")], 1.7)).toEqual({
      kind: "needed",
      average: 1.7,
      step: 1.7,
    });
  });

  it("says when the target is safe or out of reach", () => {
    expect(neededAverage(all, 3.0)).toEqual({ kind: "safe" });
    expect(neededAverage(all, 1.2)).toEqual({
      kind: "out-of-reach",
      best: 1.4,
    });
  });

  it("says when nothing is left to change", () => {
    expect(neededAverage(passed, 1.0)).toEqual({
      kind: "nothing-left",
      average: 1.8,
    });
  });

  it("has the German grade steps", () => {
    expect(GRADE_STEPS).toHaveLength(10);
  });
});
