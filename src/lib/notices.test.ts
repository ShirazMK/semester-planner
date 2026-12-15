import { describe, expect, it } from "vitest";
import { TERMS } from "../data/tuBraunschweig";
import type { Module } from "../types";
import { gapModules, localNotices, sortNotices, type Notice } from "./notices";

const modules: Module[] = [
  { id: "db", name: "Databases", ects: 6, semester: 3, status: "in-progress" },
  {
    id: "os",
    name: "Operating Systems",
    ects: 8,
    semester: 3,
    status: "in-progress",
    registered: true,
  },
];
const none = new Set<string>();
const at = (
  today: string,
  office: "informatik" | null = "informatik",
  paid = none,
) => localNotices(TERMS, modules, office, paid, today);

describe("localNotices", () => {
  it("gives a calm heads-up the day before registration opens", () => {
    const [notice] = at("2026-12-14");
    expect(notice).toMatchObject({
      urgent: false,
      title: "Exam registration opens tomorrow",
    });
    expect(notice.body).toMatch(/15/);
    expect(notice.body).toMatch(/January|Januar/);
  });

  it("is quiet when nothing is close", () => {
    expect(at("2026-12-20")).toEqual([]);
  });

  it("warns urgently before registration closes, naming the open exams", () => {
    const [notice] = at("2027-01-13");
    expect(notice).toMatchObject({
      urgent: true,
      title: "Exam registration closes in 2 days",
    });
    expect(notice.body).toBe("Not registered yet: Databases.");
  });

  it("brings a filed warning back for the last days", () => {
    const week = at("2027-01-10")[0].id;
    const last = at("2027-01-14")[0].id;
    expect(week).not.toBe(last);
  });

  it("reminds about the fee two weeks ahead, and urgently in the last 3 days", () => {
    const soon = at("2027-01-20", null).find((n) =>
      n.title.startsWith("Semester fee"),
    )!;
    expect(soon).toMatchObject({
      urgent: false,
      title: "Semester fee due in 12 days",
    });
    const final = at("2027-01-31", null).find((n) =>
      n.title.startsWith("Semester fee"),
    )!;
    expect(final).toMatchObject({
      urgent: true,
      title: "Semester fee due tomorrow",
    });
  });

  it("stops reminding once the fee is ticked", () => {
    const id = "fee:ss27-fee";
    expect(at("2027-01-20", null, new Set([id]))).toEqual([]);
  });
});

describe("sortNotices and gapModules", () => {
  const notices: Notice[] = [
    { id: "a", kind: "info", urgent: false, title: "A", from: "x" },
    {
      id: "b",
      kind: "cancelled",
      urgent: true,
      title: "B",
      moduleId: "db",
      from: "Stud.IP",
    },
  ];

  it("puts urgent notices first", () => {
    expect(sortNotices(notices).map((n) => n.id)).toEqual(["b", "a"]);
  });

  it("leaves a gap in a brick until its cancellation is seen", () => {
    expect([...gapModules(notices, none)]).toEqual(["db"]);
    expect(gapModules(notices, new Set(["b"])).size).toBe(0);
  });
});
