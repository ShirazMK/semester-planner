import { describe, expect, it } from "vitest";
import type { Module } from "../types";
import type { StudipChange } from "./remoteStudip";
import { formatSession, matchModule, studipNotices } from "./studipNotices";

const modules: Module[] = [
  { id: "db", name: "Databases", ects: 6, semester: 3, status: "in-progress" },
  { id: "st", name: "Statistik", ects: 6, semester: 3, status: "in-progress" },
];

const change = (c: Partial<StudipChange>): StudipChange => ({
  id: "x",
  kind: "cancelled",
  title: "Statistik (Vorlesung)",
  startsAt: "2027-01-12T14:00",
  location: null,
  previous: null,
  ...c,
});

describe("formatSession", () => {
  it("shows the local time as Stud.IP gave it", () => {
    expect(formatSession("2027-01-12T14:00")).toBe("Tue 12 Jan, 14:00");
    expect(formatSession("2027-01-12")).toBe("Tue 12 Jan");
  });
});

describe("matchModule", () => {
  it("finds the module inside a longer Stud.IP title", () => {
    expect(matchModule("Statistik (Vorlesung)", modules)?.id).toBe("st");
    expect(
      matchModule("Übung zu Statistik für Informatiker", modules)?.id,
    ).toBe("st");
    expect(matchModule("Analysis I", modules)).toBeNull();
  });
});

describe("studipNotices", () => {
  it("makes a cancellation urgent and links it to its module", () => {
    const [notice] = studipNotices([change({})], modules, "2026-12-15");
    expect(notice).toMatchObject({
      kind: "cancelled",
      urgent: true,
      moduleId: "st",
      from: "Stud.IP",
      title: "Statistik (Vorlesung): Tue 12 Jan, 14:00 is cancelled",
    });
  });

  it("describes room changes and moved sessions calmly", () => {
    const [room, moved] = studipNotices(
      [
        change({
          id: "r",
          kind: "room",
          location: "PK 2.2",
          previous: "SN 19.1",
        }),
        change({
          id: "m",
          kind: "moved",
          startsAt: "2027-01-14T10:00",
          previous: "2027-01-12T14:00",
        }),
      ],
      modules,
      "2026-12-15",
    );
    expect(room).toMatchObject({
      urgent: false,
      title: "Statistik (Vorlesung) moves to PK 2.2",
      body: "Tue 12 Jan, 14:00, instead of SN 19.1.",
    });
    expect(moved).toMatchObject({
      title: "Statistik (Vorlesung) moves to Thu 14 Jan, 10:00",
      body: "It was on Tue 12 Jan, 14:00.",
    });
  });

  it("drops sessions that are over", () => {
    expect(studipNotices([change({})], modules, "2027-01-13")).toEqual([]);
  });
});
