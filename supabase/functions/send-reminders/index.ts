// Supabase Edge Function (Deno): sends the reminders that are due as Web Push
// notifications, to every browser where the user turned reminders on (#60).
// Runs every hour (see supabase/send-reminders-schedule.sql); sends nothing
// before 9:00 Braunschweig time.
//
// Deploy:   supabase functions deploy send-reminders --no-verify-jwt
// Secrets:  supabase secrets set CRON_SECRET=<the same as studip-sync> \
//             VAPID_PUBLIC_KEY=<public key> VAPID_PRIVATE_KEY=<private key> \
//             VAPID_SUBJECT=mailto:<an address people can write to>
// Keys:     npx web-push generate-vapid-keys

import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import {
  berlinNow,
  pickReminders,
  safeEqual,
  SEND_FROM_HOUR,
  type ReminderRow,
} from "../_shared/reminders.ts";

/** Sent reminders are kept this long, so a reminder is never sent twice. */
const KEEP_DAYS = 60;

Deno.serve(async (request) => {
  const secret = Deno.env.get("CRON_SECRET") ?? "";
  const given = request.headers.get("x-cron-secret") ?? "";
  if (secret.length < 16 || !safeEqual(given, secret))
    return new Response("Forbidden", { status: 403 });

  const { date: today, hour } = berlinNow(new Date());
  if (hour < SEND_FROM_HOUR) return Response.json({ sent: 0, waiting: true });

  webpush.setVapidDetails(
    Deno.env.get("VAPID_SUBJECT")!,
    Deno.env.get("VAPID_PUBLIC_KEY")!,
    Deno.env.get("VAPID_PRIVATE_KEY")!,
  );
  const db = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  const { data: due, error } = await db
    .from("reminders")
    .select("user_id, id, group_key, send_on, until_on, title, body")
    .is("sent_at", null)
    .lte("send_on", today)
    .gte("until_on", today);
  if (error) return new Response(error.message, { status: 500 });
  const rows = (due ?? []) as ReminderRow[];
  const picked = pickReminders(rows, today);

  const users = [...new Set(picked.map((r) => r.user_id))];
  const { data: subscriptions, error: subError } = users.length
    ? await db
        .from("push_subscriptions")
        .select("user_id, endpoint, p256dh, auth")
        .in("user_id", users)
    : { data: [], error: null };
  if (subError) return new Response(subError.message, { status: 500 });

  let sent = 0;
  const gone = new Set<string>();
  for (const reminder of picked) {
    for (const s of subscriptions ?? []) {
      if (s.user_id !== reminder.user_id || gone.has(s.endpoint)) continue;
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({
            title: reminder.title,
            body: reminder.body,
            tag: reminder.group_key,
          }),
          { TTL: 60 * 60 * 24 },
        );
        sent++;
      } catch (e) {
        // The browser unsubscribed or the address expired: forget it
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) gone.add(s.endpoint);
      }
    }
  }

  if (gone.size > 0)
    await db
      .from("push_subscriptions")
      .delete()
      .in("endpoint", [...gone]);

  // Every due row is done now: the latest of its group went out, the rest are replaced by it
  const now = new Date().toISOString();
  for (const user of new Set(rows.map((r) => r.user_id))) {
    await db
      .from("reminders")
      .update({ sent_at: now })
      .eq("user_id", user)
      .in(
        "id",
        rows.filter((r) => r.user_id === user).map((r) => r.id),
      );
  }

  const cutoff = new Date(Date.now() - KEEP_DAYS * 86_400_000)
    .toISOString()
    .slice(0, 10);
  await db.from("reminders").delete().lt("until_on", cutoff);

  return Response.json({ due: rows.length, sent, removed: gone.size });
});
