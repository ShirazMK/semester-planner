import { describe, expect, it } from "vitest";
import type { Module } from "../types";
import { moduleToRow, rowToModule } from "./remoteModules";

const module: Module = {
  id: "6a3f…",
  name: "Databases",
  ects: 7.5,
  semester: 3,
  status: "passed",
  grade: 1.3,
  examDate: "2027-02-10",
};

describe("row mapping", () => {
  it("round-trips a module", () => {
    expect(rowToModule(moduleToRow(module))).toEqual(module);
  });

  it("reads numerics sent as strings and nulls", () => {
    expect(
      rowToModule({
        id: "x",
        name: "Stats",
        ects: "6.0",
        semester: 2,
        status: "planned",
        grade: null,
        exam_date: null,
      }),
    ).toEqual({
      id: "x",
      name: "Stats",
      ects: 6,
      semester: 2,
      status: "planned",
    });
  });

  it("rejects rows that are not valid modules", () => {
    expect(
      rowToModule({ ...moduleToRow(module), status: "archived" }),
    ).toBeNull();
  });
});

describe("registration column", () => {
  it("round-trips a registration", () => {
    const registered: Module = {
      ...module,
      status: "in-progress",
      grade: undefined,
      registered: true,
    };
    delete registered.grade;
    expect(moduleToRow(registered).registered).toBe(true);
    expect(rowToModule(moduleToRow(registered))).toEqual(registered);
  });

  it("reads databases that do not have the column yet", () => {
    const { registered: _unused, ...row } = moduleToRow({
      ...module,
      status: "in-progress",
    });
    void _unused;
    expect(rowToModule(row)?.registered).toBeUndefined();
  });
});
