import { describe, expect, it } from "vitest";
import {
  diffFeeds,
  isStudipFeedUrl,
  parseFeed,
  parseIcsDate,
  trimSnapshot,
  unescapeText,
  unfold,
} from "../../supabase/functions/_shared/studip";

/** A small feed: one event per session, as a Stud.IP calendar export lists them */
function feed(...events: string[]) {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Stud.IP//EN",
    ...events,
    "END:VCALENDAR",
  ].join("\r\n");
}

function event(fields: Record<string, string>) {
  return [
    "BEGIN:VEVENT",
    ...Object.entries(fields).map(([k, v]) => `${k}:${v}`),
    "END:VEVENT",
  ].join("\r\n");
}

const db = {
  UID: "db-0112@studip",
  "DTSTART;TZID=Europe/Berlin": "20270112T140000",
  "DTEND;TZID=Europe/Berlin": "20270112T153000",
  SUMMARY: "Datenbanken (Vorlesung)",
  LOCATION: "PK 4.7",
};
const stats = {
  UID: "stats-0114@studip",
  "DTSTART;TZID=Europe/Berlin": "20270114T100000",
  SUMMARY: "Statistik",
  LOCATION: "SN 19.1",
};
const now = "2026-12-15T09:00";
const before = parseFeed(feed(event(db), event(stats)));

describe("reading a feed", () => {
  it("unfolds long lines and unescapes text", () => {
    expect(unfold("SUMMARY:Daten\r\n banken\r\nX:1")).toEqual([
      "SUMMARY:Datenbanken",
      "X:1",
    ]);
    expect(unescapeText(String.raw`A\, B\; C\\D\nE`)).toBe("A, B; C\\D\nE");
  });

  it("reads dates as Braunschweig local time", () => {
    expect(parseIcsDate("20270112T140000")).toBe("2027-01-12T14:00");
    // 13:00 UTC is 14:00 in Braunschweig in winter, 15:00 in summer
    expect(parseIcsDate("20270112T130000Z")).toBe("2027-01-12T14:00");
    expect(parseIcsDate("20270601T130000Z")).toBe("2027-06-01T15:00");
    expect(parseIcsDate("20270112")).toBe("2027-01-12");
    expect(parseIcsDate("soon")).toBeNull();
  });

  it("keeps one session per event and ignores reminders inside it", () => {
    const parsed = parseFeed(
      feed(
        [
          "BEGIN:VEVENT",
          "UID:a",
          "DTSTART:20270112T140000",
          "SUMMARY:Datenbanken",
          "BEGIN:VALARM",
          "SUMMARY:Reminder",
          "END:VALARM",
          "END:VEVENT",
        ].join("\r\n"),
      ),
    );
    expect(parsed.sessions.a).toMatchObject({
      title: "Datenbanken",
      start: "2027-01-12T14:00",
      cancelled: false,
    });
  });
});

describe("finding changes", () => {
  it("reports nothing on the first check: it only remembers", () => {
    expect(diffFeeds(null, before, now)).toEqual([]);
  });

  it("reports nothing when nothing changed", () => {
    expect(
      diffFeeds(before, parseFeed(feed(event(db), event(stats))), now),
    ).toEqual([]);
  });

  it("1. a session that disappears from the feed is cancelled", () => {
    const [change] = diffFeeds(before, parseFeed(feed(event(stats))), now);
    expect(change).toMatchObject({
      kind: "cancelled",
      title: "Datenbanken (Vorlesung)",
      start: "2027-01-12T14:00",
    });
  });

  it("2. a session marked STATUS:CANCELLED is cancelled", () => {
    const after = parseFeed(
      feed(event({ ...db, STATUS: "CANCELLED" }), event(stats)),
    );
    expect(diffFeeds(before, after, now).map((c) => c.kind)).toEqual([
      "cancelled",
    ]);
  });

  it("3. a session saying it falls out is cancelled, and the title stays clean", () => {
    const after = parseFeed(
      feed(
        event({ ...db, SUMMARY: "fällt aus: Datenbanken (Vorlesung)" }),
        event(stats),
      ),
    );
    const [change] = diffFeeds(before, after, now);
    expect(change).toMatchObject({
      kind: "cancelled",
      title: "Datenbanken (Vorlesung)",
    });
    const described = parseFeed(
      feed(
        event({ ...db, DESCRIPTION: "Die Vorlesung entfällt heute." }),
        event(stats),
      ),
    );
    expect(diffFeeds(before, described, now)[0].kind).toBe("cancelled");
  });

  it("4. a date newly taken out of a weekly series is cancelled", () => {
    const weekly = {
      UID: "os@studip",
      "DTSTART;TZID=Europe/Berlin": "20261020T080000",
      RRULE: "FREQ=WEEKLY;UNTIL=20270206T000000Z",
      SUMMARY: "Betriebssysteme",
    };
    const old = parseFeed(feed(event(weekly)));
    const after = parseFeed(
      feed(
        event({ ...weekly, "EXDATE;TZID=Europe/Berlin": "20270119T080000" }),
      ),
    );
    expect(diffFeeds(old, after, now)).toMatchObject([
      {
        kind: "cancelled",
        title: "Betriebssysteme",
        start: "2027-01-19T08:00",
      },
    ]);
    // ...and it is not reported again on the next check
    expect(diffFeeds(after, after, now)).toEqual([]);
  });

  it("finds a room change and a moved session", () => {
    const after = parseFeed(
      feed(
        event({ ...db, LOCATION: "PK 2.2" }),
        event({ ...stats, "DTSTART;TZID=Europe/Berlin": "20270115T100000" }),
      ),
    );
    expect(diffFeeds(before, after, now)).toMatchObject([
      { kind: "room", location: "PK 2.2", previous: "PK 4.7" },
      {
        kind: "moved",
        start: "2027-01-15T10:00",
        previous: "2027-01-14T10:00",
      },
    ]);
  });

  it("ignores sessions that are already over", () => {
    expect(diffFeeds(before, parseFeed(feed()), "2027-02-01T00:00")).toEqual(
      [],
    );
  });

  it("gives every change a stable id, so a filed notice stays filed", () => {
    const after = parseFeed(feed(event(stats)));
    expect(diffFeeds(before, after, now)[0].id).toBe(
      diffFeeds(before, after, "2026-12-20T00:00")[0].id,
    );
  });
});

describe("trimSnapshot", () => {
  it("keeps only the coming months", () => {
    const far = {
      ...db,
      UID: "far",
      "DTSTART;TZID=Europe/Berlin": "20280101T100000",
    };
    const past = {
      ...db,
      UID: "past",
      "DTSTART;TZID=Europe/Berlin": "20261201T100000",
    };
    const trimmed = trimSnapshot(
      parseFeed(feed(event(db), event(far), event(past))),
      now,
    );
    expect(Object.keys(trimmed.sessions)).toEqual(["db-0112@studip"]);
  });
});

describe("isStudipFeedUrl", () => {
  it("accepts only TU Braunschweig's Stud.IP over HTTPS", () => {
    expect(
      isStudipFeedUrl(
        "https://studip.tu-braunschweig.de/dispatch.php/ical/index/abc123",
      ),
    ).toBe(true);
    expect(isStudipFeedUrl("http://studip.tu-braunschweig.de/x")).toBe(false);
    expect(
      isStudipFeedUrl("https://studip.tu-braunschweig.de.evil.com/x"),
    ).toBe(false);
    expect(isStudipFeedUrl("https://user:pw@studip.tu-braunschweig.de/x")).toBe(
      false,
    );
    expect(isStudipFeedUrl("http://localhost:54321/")).toBe(false);
    expect(isStudipFeedUrl("not a url")).toBe(false);
  });
});
