// Shared by the send-reminders Edge Function and the planner's tests (#60).
// No imports, so it runs the same in Deno and in Vitest.

/** A row of public.reminders, as the function reads it. */
export interface ReminderRow {
  user_id: string;
  id: string;
  group_key: string;
  send_on: string;
  until_on: string;
  title: string;
  body: string;
}

/** Reminders go out from 9:00, Braunschweig time, never at night. */
export const SEND_FROM_HOUR = 9;

const berlin = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Berlin",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
});

/** Today's date and the hour in Braunschweig. */
export function berlinNow(now: Date): { date: string; hour: number } {
  const parts = Object.fromEntries(
    berlin.formatToParts(now).map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number(parts.hour),
  };
}

/**
 * Of the due rows (send_on reached, until_on not passed, not sent), the ones
 * to push: only the latest of each user's group, so someone who comes back
 * after a while gets "closes tomorrow", not also "closes in a week".
 */
export function pickReminders(
  rows: ReminderRow[],
  today: string,
): ReminderRow[] {
  const latest = new Map<string, ReminderRow>();
  for (const row of rows) {
    if (row.send_on > today || row.until_on < today) continue;
    const key = `${row.user_id}\u0000${row.group_key}`;
    const current = latest.get(key);
    if (!current || row.send_on > current.send_on) latest.set(key, row);
  }
  return [...latest.values()];
}

/** A Stud.IP change as a reminder, sent right away. */
export function studipReminder(
  change: {
    id: string;
    kind: "cancelled" | "room" | "moved";
    title: string;
    start: string;
    location?: string;
    previous?: string;
  },
  today: string,
): Omit<ReminderRow, "user_id"> {
  const when = change.start.replace("T", " ");
  const heading = {
    cancelled: "Cancelled",
    room: "Room change",
    moved: "Moved",
  }[change.kind];
  const body =
    change.kind === "room"
      ? `${when}: now in ${change.location ?? "another room"}.`
      : change.kind === "moved"
        ? `Now ${when}${change.previous ? `, was ${change.previous.replace("T", " ")}` : ""}.`
        : `${when} does not take place.`;
  return {
    id: `studip:${change.id}`,
    group_key: `studip:${change.id}`,
    send_on: today,
    until_on:
      change.start.slice(0, 10) < today ? today : change.start.slice(0, 10),
    title: `${heading}: ${change.title}`,
    body,
  };
}

/** Compares secrets without leaking how much of them matched. */
export function safeEqual(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++)
    diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}
