// Supabase Edge Function (Deno): checks every saved Stud.IP calendar link,
// compares it with the last check and saves what changed, for the planner to
// show as notices. Runs on a schedule (see supabase/studip-sync-schedule.sql).
//
// Deploy:  supabase functions deploy studip-sync
// Secret:  supabase secrets set CRON_SECRET=<a long random string>

import { createClient } from "npm:@supabase/supabase-js@2";
import {
  diffFeeds,
  isStudipFeedUrl,
  parseFeed,
  toLocal,
  trimSnapshot,
  type Snapshot,
} from "../_shared/studip.ts";
import { berlinNow, safeEqual, studipReminder } from "../_shared/reminders.ts";

const MAX_BYTES = 2_000_000;
const TIMEOUT_MS = 15_000;

async function fetchFeed(url: string): Promise<string> {
  // Checked again here: the database already only accepts Stud.IP links
  if (!isStudipFeedUrl(url)) throw new Error("This is not a Stud.IP link.");
  const response = await fetch(url, {
    // A redirect could lead anywhere, so it is refused
    redirect: "error",
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { Accept: "text/calendar" },
  });
  if (response.status === 404 || response.status === 403)
    throw new Error(
      "Stud.IP no longer accepts this link. Create a new one in Stud.IP and save it again.",
    );
  if (!response.ok) throw new Error(`Stud.IP answered ${response.status}.`);
  const length = Number(response.headers.get("content-length") ?? 0);
  if (length > MAX_BYTES) throw new Error("The calendar is too large.");
  const text = await response.text();
  if (text.length > MAX_BYTES) throw new Error("The calendar is too large.");
  if (!text.trimStart().startsWith("BEGIN:VCALENDAR"))
    throw new Error("This link does not return a calendar.");
  return text;
}

Deno.serve(async (request) => {
  const secret = Deno.env.get("CRON_SECRET") ?? "";
  const given = request.headers.get("x-cron-secret") ?? "";
  if (secret.length < 16 || !safeEqual(given, secret))
    return new Response("Forbidden", { status: 403 });

  const db = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  const { data: feeds, error } = await db
    .from("studip_feeds")
    .select("user_id, url, snapshot");
  if (error) return new Response(error.message, { status: 500 });

  let checked = 0;
  let found = 0;
  for (const feed of feeds ?? []) {
    const now = toLocal(new Date());
    try {
      const current = parseFeed(await fetchFeed(feed.url));
      const changes = diffFeeds(feed.snapshot as Snapshot | null, current, now);
      if (changes.length > 0) {
        const { error: insertError } = await db.from("studip_changes").upsert(
          changes.map((c) => ({
            id: c.id,
            user_id: feed.user_id,
            kind: c.kind,
            title: c.title,
            starts_at: c.start,
            location: c.location ?? null,
            previous: c.previous ?? null,
          })),
          { onConflict: "user_id,id", ignoreDuplicates: true },
        );
        if (insertError) throw new Error(insertError.message);
        // Also as reminders, pushed by send-reminders where they are turned on (#60)
        const today = berlinNow(new Date()).date;
        const { error: reminderError } = await db.from("reminders").upsert(
          changes.map((c) => ({
            user_id: feed.user_id,
            ...studipReminder(c, today),
          })),
          { onConflict: "user_id,id", ignoreDuplicates: true },
        );
        // The notices are saved; a missing reminder must not mark the feed as broken
        if (reminderError)
          console.error(`Reminders not saved: ${reminderError.message}`);
        found += changes.length;
      }
      await db
        .from("studip_feeds")
        .update({
          snapshot: trimSnapshot(current, now),
          checked_at: new Date().toISOString(),
          last_error: null,
        })
        .eq("user_id", feed.user_id);
    } catch (e) {
      const message =
        e instanceof Error && e.name === "TimeoutError"
          ? "Stud.IP did not answer in time."
          : e instanceof Error
            ? e.message
            : String(e);
      await db
        .from("studip_feeds")
        .update({ checked_at: new Date().toISOString(), last_error: message })
        .eq("user_id", feed.user_id);
    }
    checked++;
  }

  return Response.json({ checked, found });
});
