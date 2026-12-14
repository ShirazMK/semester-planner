import { describe, expect, it } from "vitest";
import { parseModules, parseTarget } from "./storage";

const good = {
  id: "a",
  name: "Analysis",
  ects: 9,
  semester: 1,
  status: "passed",
  grade: 2.3,
};

describe("parseModules", () => {
  it("keeps valid modules", () => {
    expect(parseModules([good])).toEqual([good]);
  });

  it("returns an empty list for anything that is not a list", () => {
    expect(parseModules(null)).toEqual([]);
    expect(parseModules({ modules: [] })).toEqual([]);
    expect(parseModules("[]")).toEqual([]);
  });

  it("skips broken entries but keeps the rest", () => {
    const broken = [
      good,
      null,
      { ...good, id: "b", ects: -1 },
      { ...good, id: "c", status: "x" },
    ];
    expect(parseModules(broken)).toEqual([good]);
  });

  it("drops impossible grades and dates", () => {
    const [module] = parseModules([
      { ...good, grade: 9, examDate: "tomorrow" },
    ]);
    expect(module.grade).toBeUndefined();
    expect(module.examDate).toBeUndefined();
  });
});

describe("parseTarget", () => {
  it("falls back to 180", () => {
    expect(parseTarget(undefined)).toBe(180);
    expect(parseTarget(-5)).toBe(180);
    expect(parseTarget(120)).toBe(120);
  });
});

describe("parseModules registration", () => {
  it("keeps a registration only on modules not passed yet", () => {
    const [open, passed] = parseModules([
      { ...good, id: "o", status: "in-progress", registered: true },
      { ...good, id: "p", registered: true },
    ]);
    expect(open.registered).toBe(true);
    expect(passed.registered).toBeUndefined();
  });
});
