import { describe, expect, it } from "vitest";
import { TERMS, type TermEvent } from "../data/tuBraunschweig";
import { currentTerm, monthTicks, placeEvents, position } from "./timeline";

const source = { label: "x", url: "https://www.tu-braunschweig.de/x" };
const ev = (id: string, start: string, end?: string): TermEvent => ({
  id,
  kind: "lectures",
  title: id,
  start,
  end,
  source,
});

describe("currentTerm", () => {
  it("shows the winter semester with the office dates", () => {
    const current = currentTerm(TERMS, "informatik", "2026-12-14")!;
    expect(current.term.id).toBe("ws-2026-27");
    expect(current.range.start).toBe("2026-10-19");
    expect(current.range.end).toBe("2027-03-31");
  });

  it("without an office the range only covers general dates", () => {
    expect(currentTerm(TERMS, null, "2026-12-14")!.range.end).toBe(
      "2027-02-06",
    );
  });

  it("moves on to the next term once the current one is over", () => {
    expect(currentTerm(TERMS, "informatik", "2027-04-02")!.term.id).toBe(
      "ss-2027",
    );
  });

  it("returns null when every term is over", () => {
    expect(currentTerm(TERMS, null, "2099-01-01")).toBeNull();
  });
});

describe("placeEvents", () => {
  const range = { start: "2027-01-01", end: "2027-01-10", days: 10 };

  it("positions periods and pins in percent", () => {
    const [period, pin] = placeEvents(
      [ev("a", "2027-01-01", "2027-01-05"), ev("b", "2027-01-06")],
      range,
      "2027-01-02",
    );
    expect(period).toMatchObject({ left: 0, width: 50, lane: 0 });
    expect(pin).toMatchObject({ left: 50, width: 0, lane: -1 });
  });

  it("stacks overlapping periods on separate lanes and reuses free ones", () => {
    const placed = placeEvents(
      [
        ev("a", "2027-01-01", "2027-01-06"),
        ev("b", "2027-01-03", "2027-01-04"),
        ev("c", "2027-01-07", "2027-01-09"),
      ],
      range,
      "2027-01-01",
    );
    expect(Object.fromEntries(placed.map((p) => [p.event.id, p.lane]))).toEqual(
      { a: 0, b: 1, c: 0 },
    );
  });
});

describe("monthTicks", () => {
  it("marks the first day of each month", () => {
    const range = { start: "2026-10-19", end: "2027-01-10", days: 84 };
    expect(monthTicks(range).map((t) => t.label)).toEqual([
      "Nov",
      "Dec",
      "Jan",
    ]);
    expect(monthTicks(range)[0].left).toBeCloseTo(
      position(range, "2026-11-01"),
    );
  });
});
