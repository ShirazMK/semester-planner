import { describe, expect, it } from "vitest";
import type { Module } from "../types";
import { PALETTE, WIDTH, wallImage } from "./wallImage";

const modules: Module[] = [
  {
    id: "a",
    name: "Analysis",
    ects: 10,
    semester: 1,
    status: "passed",
    grade: 1.7,
  },
  { id: "b", name: "Databases", ects: 5, semester: 2, status: "in-progress" },
  { id: "c", name: "Thesis", ects: 15, semester: 6, status: "planned" },
];

describe("wallImage", () => {
  const image = wallImage(modules, 180, false, "2026-12-16");

  it("has one cell per ECTS of the target, 30 to a row", () => {
    expect(image.cells).toHaveLength(180);
    expect(image.cells[30].y).toBeGreaterThan(image.cells[0].y);
    expect(image.cells[30].x).toBe(image.cells[0].x);
    expect(
      image.cells.at(-1)!.x + image.cells.at(-1)!.size,
    ).toBeLessThanOrEqual(WIDTH);
  });

  it("colours cells like the planner, and leaves open ones empty", () => {
    expect(image.cells.slice(0, 10).every((c) => c.status === "passed")).toBe(
      true,
    );
    expect(image.cells[10].status).toBe("in-progress");
    expect(image.cells[15].status).toBe("planned");
    expect(image.cells[30]).toMatchObject({ status: "empty", color: null });
    expect(Object.values(PALETTE.colors)).toContain(image.cells[0].color);
  });

  it("writes the progress and the date, but no grade unless asked", () => {
    expect(image.headline).toBe("10 of 180 ECTS");
    expect(image.percent).toBe(6);
    expect(image.grade).toBeNull();
    expect(image.footer).toBe(
      "16 December 2026 · Semester Planner · 1 brick = 1 ECTS",
    );
    expect(wallImage(modules, 180, true, "2026-12-16").grade).toBe(
      "Grade average 1.70 (estimate)",
    );
  });

  it("never puts module names in the picture", () => {
    expect(JSON.stringify(image)).not.toMatch(/Analysis|Databases|Thesis/);
  });

  it("celebrates a finished degree", () => {
    const done = wallImage(
      [{ ...modules[0], ects: 180 }],
      180,
      false,
      "2026-12-16",
    );
    expect(done.title).toBe("Degree complete!");
  });
});
