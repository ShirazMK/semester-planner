import { describe, expect, it } from "vitest";
import {
  berlinNow,
  pickReminders,
  safeEqual,
  studipReminder,
  type ReminderRow,
} from "../../supabase/functions/_shared/reminders";

const row = (extra: Partial<ReminderRow>): ReminderRow => ({
  user_id: "u1",
  id: "r",
  group_key: "g",
  send_on: "2027-01-08",
  until_on: "2027-01-15",
  title: "t",
  body: "b",
  ...extra,
});

describe("berlinNow", () => {
  it("uses Braunschweig time, in winter and summer", () => {
    expect(berlinNow(new Date("2027-01-14T23:30:00Z"))).toEqual({
      date: "2027-01-15",
      hour: 0,
    });
    expect(berlinNow(new Date("2027-07-01T07:00:00Z"))).toEqual({
      date: "2027-07-01",
      hour: 9,
    });
  });
});

describe("pickReminders", () => {
  it("sends only the latest due reminder of each user's group", () => {
    const rows = [
      row({ id: "week", send_on: "2027-01-08" }),
      row({ id: "day", send_on: "2027-01-14" }),
      row({ id: "other-user", user_id: "u2" }),
      row({
        id: "later",
        group_key: "exam",
        send_on: "2027-01-20",
        until_on: "2027-01-23",
      }),
      row({ id: "over", group_key: "old", until_on: "2027-01-10" }),
    ];
    expect(pickReminders(rows, "2027-01-14").map((r) => r.id)).toEqual([
      "day",
      "other-user",
    ]);
  });
});

describe("studipReminder", () => {
  it("turns a cancelled session into a reminder sent today", () => {
    expect(
      studipReminder(
        {
          id: "c1",
          kind: "cancelled",
          title: "Databases",
          start: "2027-01-12T14:00",
        },
        "2027-01-10",
      ),
    ).toEqual({
      id: "studip:c1",
      group_key: "studip:c1",
      send_on: "2027-01-10",
      until_on: "2027-01-12",
      title: "Cancelled: Databases",
      body: "2027-01-12 14:00 does not take place.",
    });
  });

  it("says where a session moved to", () => {
    const room = studipReminder(
      {
        id: "r",
        kind: "room",
        title: "Statistics",
        start: "2027-01-12T10:00",
        location: "PK 4.7",
      },
      "2027-01-10",
    );
    expect(room.title).toBe("Room change: Statistics");
    expect(room.body).toBe("2027-01-12 10:00: now in PK 4.7.");
  });
});

describe("safeEqual", () => {
  it("compares secrets", () => {
    expect(safeEqual("a-long-secret", "a-long-secret")).toBe(true);
    expect(safeEqual("a-long-secret", "a-long-secreT")).toBe(false);
    expect(safeEqual("short", "a-long-secret")).toBe(false);
  });
});
