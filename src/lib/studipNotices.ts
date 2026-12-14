import type { Module } from "../types";
import type { Notice } from "./notices";
import type { StudipChange } from "./remoteStudip";

const when = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});
const whenDay = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** "2027-01-12T14:00" → "Tue 12 Jan, 14:00" (Stud.IP times are already local) */
export function formatSession(local: string): string {
  const date = new Date(
    `${local.length === 10 ? `${local}T00:00` : local}:00Z`,
  );
  return (local.length === 10 ? whenDay : when)
    .format(date)
    .replace(" at", ",");
}

const normalise = (text: string) =>
  text
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Stud.IP course titles are often longer or German, so match on the name inside. */
export function matchModule(title: string, modules: Module[]): Module | null {
  const t = normalise(title);
  if (!t) return null;
  return (
    modules.find((m) => {
      const name = normalise(m.name);
      return name.length > 2 && (t.includes(name) || name.includes(t));
    }) ?? null
  );
}

/** Stud.IP changes as notices. Past sessions are left out. */
export function studipNotices(
  changes: StudipChange[],
  modules: Module[],
  today: string,
): Notice[] {
  return changes
    .filter((c) => c.startsAt.slice(0, 10) >= today)
    .map((c): Notice => {
      const module = matchModule(c.title, modules);
      const base = {
        id: c.id,
        from: "Stud.IP",
        moduleId: module?.id,
      };
      switch (c.kind) {
        case "cancelled":
          return {
            ...base,
            kind: "cancelled",
            urgent: true,
            title: `${c.title}: ${formatSession(c.startsAt)} is cancelled`,
            body: "Stud.IP no longer lists this session.",
          };
        case "room":
          return {
            ...base,
            kind: "room",
            urgent: false,
            title: `${c.title} moves to ${c.location}`,
            body: `${formatSession(c.startsAt)}${c.previous ? `, instead of ${c.previous}` : ""}.`,
          };
        case "moved":
          return {
            ...base,
            kind: "room",
            urgent: false,
            title: `${c.title} moves to ${formatSession(c.startsAt)}`,
            body: c.previous
              ? `It was on ${formatSession(c.previous)}.`
              : undefined,
          };
      }
    });
}
