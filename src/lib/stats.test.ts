import { describe, expect, it } from "vitest";
import type { Module } from "../types";
import { groupBySemester, sumEcts } from "./stats";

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
