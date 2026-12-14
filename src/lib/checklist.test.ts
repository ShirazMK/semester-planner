import { describe, expect, it } from "vitest";
import { TERMS } from "../data/tuBraunschweig";
import type { Module } from "../types";
import {
  checklistItems,
  checklistWarning,
  examModules,
  needsRegistration,
  registrationClosingSoon,
  registrationDeadline,
} from "./checklist";

const mod = (id: string, extra: Partial<Module> = {}): Module => ({
  id,
  name: `Module ${id}`,
  ects: 5,
  semester: 3,
  status: "in-progress",
  ...extra,
});
const modules = [
  mod("a"),
  mod("b"),
  mod("passed", { status: "passed", grade: 1.7 }),
  mod("later", { status: "planned" }),
  mod("planned-exam", { status: "planned", examDate: "2027-02-10" }),
];
const none = new Set<string>();

describe("examModules", () => {
  it("takes modules in progress and planned ones with an exam ahead", () => {
    expect(examModules(modules, "2026-12-14").map((m) => m.id)).toEqual([
      "a",
      "b",
      "planned-exam",
    ]);
  });
});

describe("checklistItems", () => {
  it("lists the fee and one registration per exam", () => {
    const items = checklistItems(
      TERMS,
      modules,
      "informatik",
      none,
      "2026-12-14",
    );
    expect(items.map((i) => i.kind)).toEqual([
      "fee",
      "registration",
      "registration",
      "registration",
    ]);
    expect(items[0].label).toBe(
      "Pay the semester fee for summer 2027 (re-registration)",
    );
    expect(items[0].amount).toBe(473.36);
  });

  it("waits while registration has not opened and the fee is far away", () => {
    const items = checklistItems(
      TERMS,
      modules,
      "informatik",
      none,
      "2026-12-14",
    );
    expect(items.find((i) => i.kind === "fee")!.state).toBe("open");
    expect(items.find((i) => i.kind === "registration")!.state).toBe("waiting");
  });

  it("warns a week before registration closes, until the item is ticked", () => {
    const today = "2027-01-10";
    const items = checklistItems(TERMS, modules, "informatik", none, today);
    const first = items.find((i) => i.kind === "registration")!;
    expect(first.state).toBe("warning");

    // Registering is saved on the module itself
    const registered = modules.map((m) =>
      m.id === first.module!.id ? { ...m, registered: true } : m,
    );
    const ticked = checklistItems(TERMS, registered, "informatik", none, today);
    expect(ticked.find((i) => i.id === first.id)!.state).toBe("done");
    // Done items go to the end
    expect(ticked.at(-1)!.id).toBe(first.id);
  });

  it("warns two weeks before the fee is due", () => {
    const items = checklistItems(TERMS, [], null, none, "2027-01-20");
    expect(items).toHaveLength(1);
    expect(items[0].state).toBe("warning");
  });

  it("cannot judge registrations without an exam office", () => {
    const items = checklistItems(TERMS, modules, null, none, "2027-01-10");
    expect(items.find((i) => i.kind === "registration")!.state).toBe("unknown");
  });

  it("keeps a tick with its module, whatever the order", () => {
    const a = checklistItems(TERMS, modules, "informatik", none, "2026-12-14");
    const b = checklistItems(
      TERMS,
      [...modules].reverse(),
      "informatik",
      none,
      "2026-12-14",
    );
    const idOf = (items: typeof a, m: string) =>
      items.find((i) => i.module?.id === m)!.id;
    expect(idOf(a, "a")).toBe(idOf(b, "a"));
    expect(idOf(a, "a")).toBe("register:a:ws-2026-27");
  });
});

describe("checklistWarning", () => {
  it("is quiet when nothing is pressing", () => {
    expect(
      checklistWarning(
        checklistItems(TERMS, modules, "informatik", none, "2026-12-14"),
      ),
    ).toBeNull();
  });

  it("sums up fee and registrations in one sentence", () => {
    // 13 Jan: registration closes in 2 days; the fee is 19 days away
    expect(
      checklistWarning(
        checklistItems(TERMS, modules, "informatik", none, "2027-01-13"),
      ),
    ).toBe("Registration closes in 2 days and 3 exams are not ticked yet.");
    expect(
      checklistWarning(checklistItems(TERMS, [], null, none, "2027-01-31")),
    ).toBe("The semester fee is due in 1 day.");
  });
});

describe("registration helpers", () => {
  it("knows which modules still need a registration", () => {
    expect(needsRegistration(mod("x"))).toBe(true);
    expect(needsRegistration(mod("x", { status: "planned" }))).toBe(false);
    expect(
      needsRegistration(
        mod("x", { status: "planned", examDate: "2027-02-01" }),
      ),
    ).toBe(true);
    expect(needsRegistration(mod("x", { status: "passed" }))).toBe(false);
  });

  it("flags the last week before registration closes", () => {
    const at = (today: string) =>
      registrationClosingSoon(registrationDeadline(TERMS, "informatik", today));
    expect(at("2026-12-14")).toBe(false);
    expect(at("2027-01-07")).toBe(false);
    expect(at("2027-01-08")).toBe(true);
    expect(at("2027-01-15")).toBe(true);
    expect(at("2027-01-16")).toBe(false);
    expect(
      registrationClosingSoon(registrationDeadline(TERMS, null, "2027-01-10")),
    ).toBe(false);
  });
});
