import { describe, expect, it } from "vitest";
import { TERMS, type TermEvent } from "../data/tuBraunschweig";
import { isIsoDate } from "./validate";
import {
  describeStatus,
  eventStatus,
  eventsFor,
  isUrgent,
  nextDeadline,
  statusPhrase,
  upcomingEvents,
} from "./deadlines";

const period: TermEvent = {
  id: "p",
  kind: "exam-registration",
  title: "Exam registration",
  start: "2026-12-15",
  end: "2027-01-15",
  source: { label: "x", url: "https://www.tu-braunschweig.de/x" },
};
const fee: TermEvent = {
  ...period,
  id: "f",
  kind: "fee",
  title: "Semester fee",
  start: "2027-02-01",
  end: undefined,
};

describe("eventStatus", () => {
  it("counts down to a period, then through it", () => {
    expect(eventStatus(period, "2026-12-14")).toEqual({
      state: "upcoming",
      days: 1,
    });
    expect(eventStatus(period, "2026-12-15")).toEqual({
      state: "open",
      days: 31,
    });
    expect(eventStatus(period, "2027-01-15")).toEqual({
      state: "open",
      days: 0,
    });
    expect(eventStatus(period, "2027-01-20")).toEqual({
      state: "past",
      days: 5,
    });
  });

  it("treats a single deadline as open on its own day", () => {
    expect(eventStatus(fee, "2027-02-01")).toEqual({ state: "open", days: 0 });
  });

  it("marks dates that are not announced yet", () => {
    expect(eventStatus({ ...period, start: null }, "2026-12-14")).toEqual({
      state: "tba",
      days: null,
    });
  });
});

describe("eventsFor", () => {
  it("keeps general dates and only the chosen exam office", () => {
    const ids = eventsFor(TERMS, "informatik").map((e) => e.id);
    expect(ids).toContain("ws26-lectures");
    expect(ids).toContain("ws26-informatik-registration");
    expect(ids).not.toContain("ws26-fk6-written-registration");
  });

  it("shows no office-specific dates when no office is chosen", () => {
    expect(eventsFor(TERMS, null).every((e) => !e.offices)).toBe(true);
  });
});

describe("upcomingEvents", () => {
  it("drops past events, sorts by the next relevant date and puts unannounced ones last", () => {
    const items = upcomingEvents(
      [
        fee,
        period,
        { ...period, id: "old", start: "2026-01-01", end: "2026-01-02" },
        { ...period, id: "tba", start: null },
      ],
      "2026-12-20",
    );
    // The open period ends on 15 Jan, before the fee on 1 Feb
    expect(items.map((i) => i.event.id)).toEqual(["p", "f", "tba"]);
  });
});

describe("nextDeadline", () => {
  it("finds the next thing to act on", () => {
    const next = nextDeadline(eventsFor(TERMS, "informatik"), "2026-12-14");
    expect(next?.event.id).toBe("ws26-informatik-registration");
    expect(describeStatus(next!)).toBe("Exam registration opens tomorrow");
  });

  it("moves on to the semester fee after registration closes", () => {
    const next = nextDeadline(eventsFor(TERMS, "informatik"), "2027-01-20");
    expect(next?.event.id).toBe("ss27-fee");
    expect(describeStatus(next!)).toBe(
      "Semester fee for summer 2027 (re-registration) is due in 12 days",
    );
  });
});

describe("describeStatus", () => {
  it("reads naturally", () => {
    expect(
      describeStatus({
        event: period,
        status: eventStatus(period, "2027-01-14"),
      }),
    ).toBe("Exam registration is open, 1 day left");
    expect(
      describeStatus({ event: fee, status: eventStatus(fee, "2027-02-01") }),
    ).toBe("Semester fee is due today");
  });
});

describe("TU Braunschweig data", () => {
  const all = TERMS.flatMap((t) => t.events);

  it("has unique ids", () => {
    expect(new Set(all.map((e) => e.id)).size).toBe(all.length);
  });

  it("only has real dates, with periods ending after they start", () => {
    for (const e of all) {
      if (e.start !== null) expect(isIsoDate(e.start), e.id).toBe(true);
      if (e.end !== undefined) {
        expect(isIsoDate(e.end), e.id).toBe(true);
        expect(e.end >= e.start!, e.id).toBe(true);
      }
    }
  });

  it("links every date to an official TU Braunschweig page", () => {
    for (const e of all)
      expect(e.source.url, e.id).toMatch(
        /^https:\/\/www\.tu-braunschweig\.de\//,
      );
  });

  it("gives every fee an amount or says it is not announced", () => {
    for (const e of all.filter((e) => e.kind === "fee"))
      expect(e.amount, e.id).not.toBeUndefined();
  });
});

describe("isUrgent", () => {
  const at = (event: TermEvent, today: string) =>
    isUrgent({ event, status: eventStatus(event, today) });

  it("is urgent within a week of opening or closing", () => {
    expect(at(period, "2026-12-01")).toBe(false);
    expect(at(period, "2026-12-10")).toBe(true);
    expect(at(period, "2026-12-20")).toBe(false);
    expect(at(period, "2027-01-12")).toBe(true);
  });

  it("never for things you cannot act on", () => {
    expect(at({ ...period, kind: "lectures" }, "2026-12-14")).toBe(false);
  });
});

describe("describeStatus wording", () => {
  it("says a break starts, not opens", () => {
    const lectures = {
      ...period,
      kind: "lectures" as const,
      title: "Christmas break",
    };
    expect(
      describeStatus({
        event: lectures,
        status: eventStatus(lectures, "2026-12-10"),
      }),
    ).toBe("Christmas break starts in 5 days");
  });
});

describe("statusPhrase", () => {
  it("leaves the title out, for rows that already show it", () => {
    expect(
      statusPhrase({ event: fee, status: eventStatus(fee, "2027-01-20") }),
    ).toBe("is due in 12 days");
    const lectures = { ...period, kind: "lectures" as const };
    expect(
      statusPhrase({
        event: lectures,
        status: eventStatus(lectures, "2027-01-14"),
      }),
    ).toBe("ends in 1 day");
  });
});
