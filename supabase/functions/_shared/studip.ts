/**
 * Reads a Stud.IP calendar feed (iCalendar) and finds what changed since the
 * last check: cancelled sessions, room changes and moved sessions.
 *
 * Plain TypeScript with no imports, so the same code runs in the browser tests
 * and in the Supabase Edge Function (Deno) that checks the feeds.
 */

/** The only feeds the server will fetch: TU Braunschweig's Stud.IP over HTTPS. */
export const STUDIP_ORIGIN = "https://studip.tu-braunschweig.de";

/** Stud.IP is in Braunschweig: times are compared as local German times. */
export const TIME_ZONE = "Europe/Berlin";

/** How far ahead sessions are remembered and compared */
export const LOOKAHEAD_DAYS = 120;

export function isStudipFeedUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return (
      url.protocol === "https:" &&
      url.origin === STUDIP_ORIGIN &&
      url.username === "" &&
      url.password === ""
    );
  } catch {
    return false;
  }
}

/** One session as the planner remembers it. Times are local, "2027-01-12T14:00". */
export interface Session {
  key: string;
  uid: string;
  title: string;
  start: string;
  end?: string;
  location?: string;
  cancelled: boolean;
}

/** What is remembered between checks: sessions by key, and cancelled dates per series. */
export interface Snapshot {
  sessions: Record<string, Session>;
  /** EXDATEs of recurring series: dates taken out of a weekly event */
  excluded: Record<
    string,
    { title: string; location?: string; dates: string[] }
  >;
}

export type ChangeKind = "cancelled" | "room" | "moved";

export interface Change {
  id: string;
  kind: ChangeKind;
  title: string;
  start: string;
  location?: string;
  previous?: string;
}

/** Undoes line folding: a line starting with a space or tab continues the one before. */
export function unfold(text: string): string[] {
  return text
    .replace(/\r\n|\r/g, "\n")
    .replace(/\n[ \t]/g, "")
    .split("\n");
}

/** Undoes text escaping (RFC 5545, 3.3.11). */
export function unescapeText(value: string): string {
  return value.replace(/\\([\\;,nN])/g, (_, c: string) =>
    c === "n" || c === "N" ? "\n" : c,
  );
}

interface Property {
  name: string;
  params: Record<string, string>;
  value: string;
}

function parseLine(line: string): Property | null {
  // The value starts after the first colon that is not inside a quoted parameter
  let quoted = false;
  let colon = -1;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') quoted = !quoted;
    else if (c === ":" && !quoted) {
      colon = i;
      break;
    }
  }
  if (colon === -1) return null;
  const [name, ...rawParams] = line.slice(0, colon).split(";");
  const params: Record<string, string> = {};
  for (const p of rawParams) {
    const eq = p.indexOf("=");
    if (eq > 0)
      params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1).replace(/"/g, "");
  }
  return { name: name.toUpperCase(), params, value: line.slice(colon + 1) };
}

const berlin = new Intl.DateTimeFormat("sv-SE", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** A moment as Braunschweig local time, "2027-01-12T14:00". */
export function toLocal(date: Date): string {
  return berlin.format(date).replace(" ", "T");
}

/**
 * iCalendar date or date-time → local "YYYY-MM-DDTHH:MM" (or "YYYY-MM-DD" for
 * all-day). UTC times ("Z") are converted; times with a TZID or none are taken
 * as they are, since Stud.IP feeds give Braunschweig times.
 */
export function parseIcsDate(value: string): string | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(
    value.trim(),
  );
  if (!m) return null;
  const [, y, mo, d, h, mi, s, z] = m;
  if (h === undefined) return `${y}-${mo}-${d}`;
  if (z)
    return toLocal(new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +(s ?? 0))));
  return `${y}-${mo}-${d}T${h}:${mi}`;
}

/** Words Stud.IP and lecturers use for a cancelled session */
const CANCELLED_WORDS =
  /f(ä|ae)llt\s+aus|entf(ä|ae)llt|abgesagt|ausfall|cancell?ed|canceled/i;

export function parseFeed(text: string): Snapshot {
  const snapshot: Snapshot = { sessions: {}, excluded: {} };
  let event: Property[] | null = null;
  let depth = 0;

  for (const line of unfold(text)) {
    if (line === "BEGIN:VEVENT") {
      event = [];
      depth = 0;
      continue;
    }
    if (!event) continue;
    // Skip nested blocks such as VALARM
    if (line.startsWith("BEGIN:")) depth++;
    else if (line.startsWith("END:") && line !== "END:VEVENT") depth--;
    else if (line === "END:VEVENT") {
      addEvent(snapshot, event);
      event = null;
    } else if (depth === 0) {
      const prop = parseLine(line);
      if (prop) event.push(prop);
    }
  }
  return snapshot;
}

function addEvent(snapshot: Snapshot, props: Property[]) {
  const get = (name: string) => props.find((p) => p.name === name);
  const uid = get("UID")?.value.trim();
  const start = get("DTSTART") && parseIcsDate(get("DTSTART")!.value);
  if (!uid || !start) return;

  const title = unescapeText(get("SUMMARY")?.value ?? "").trim() || "Session";
  const description = unescapeText(get("DESCRIPTION")?.value ?? "");
  const location =
    unescapeText(get("LOCATION")?.value ?? "").trim() || undefined;
  const end = get("DTEND")
    ? (parseIcsDate(get("DTEND")!.value) ?? undefined)
    : undefined;
  const recurrence = get("RECURRENCE-ID");
  const key = recurrence ? `${uid}#${parseIcsDate(recurrence.value)}` : uid;

  snapshot.sessions[key] = {
    key,
    uid,
    title: title.replace(
      /^\s*\[?(f(ä|ae)llt aus|entf(ä|ae)llt|abgesagt)\]?\s*[:-]?\s*/i,
      "",
    ),
    start,
    end,
    location,
    cancelled:
      get("STATUS")?.value.trim().toUpperCase() === "CANCELLED" ||
      CANCELLED_WORDS.test(title) ||
      CANCELLED_WORDS.test(description),
  };

  const exdates = props
    .filter((p) => p.name === "EXDATE")
    .flatMap((p) => p.value.split(","))
    .map(parseIcsDate)
    .filter((d): d is string => d !== null);
  if (exdates.length > 0 || get("RRULE")) {
    snapshot.excluded[uid] = { title, location, dates: exdates.sort() };
  }
}

const day = (local: string) => local.slice(0, 10);

/**
 * What changed between two checks, for sessions from `now` on. The first
 * check (no previous snapshot) only remembers, it reports nothing.
 */
export function diffFeeds(
  before: Snapshot | null,
  after: Snapshot,
  now: string,
): Change[] {
  if (!before) return [];
  const changes: Change[] = [];
  const upcoming = (s: Session) => s.start >= now;
  const add = (kind: ChangeKind, s: Session, previous?: string) =>
    changes.push({
      id: `studip:${kind}:${s.key}:${s.start}${kind === "room" ? `:${s.location ?? ""}` : ""}`,
      kind,
      title: s.title,
      start: s.start,
      location: s.location,
      previous,
    });

  for (const [key, old] of Object.entries(before.sessions)) {
    const current = after.sessions[key];
    if (!current) {
      // Gone from the feed. A recurring series ending is not a cancellation of
      // one session, so only single sessions that were still to come count.
      if (upcoming(old) && !old.cancelled && !before.excluded[old.uid])
        add("cancelled", old);
      continue;
    }
    if (!upcoming(current) && !upcoming(old)) continue;
    if (current.cancelled && !old.cancelled) {
      add("cancelled", current);
      continue;
    }
    if (current.cancelled) continue;
    if (current.start !== old.start) add("moved", current, old.start);
    else if (
      (current.location ?? "") !== (old.location ?? "") &&
      current.location
    )
      add("room", current, old.location);
  }

  // A date newly taken out of a weekly series
  for (const [uid, series] of Object.entries(after.excluded)) {
    const known = new Set(before.excluded[uid]?.dates ?? []);
    for (const date of series.dates) {
      if (known.has(date) || date < now.slice(0, date.length)) continue;
      const session: Session = {
        key: `${uid}#${date}`,
        uid,
        title: series.title,
        start: date,
        location: series.location,
        cancelled: true,
      };
      add("cancelled", session);
    }
  }

  return changes.sort((a, b) => a.start.localeCompare(b.start));
}

/** Keeps the snapshot small: only sessions in the coming months. */
export function trimSnapshot(snapshot: Snapshot, now: string): Snapshot {
  const limit = new Date(`${day(now)}T00:00:00Z`);
  limit.setUTCDate(limit.getUTCDate() + LOOKAHEAD_DAYS);
  const until = limit.toISOString().slice(0, 10);
  const sessions: Record<string, Session> = {};
  for (const [key, s] of Object.entries(snapshot.sessions))
    if (s.start >= day(now) && day(s.start) <= until) sessions[key] = s;
  return { sessions, excluded: snapshot.excluded };
}
