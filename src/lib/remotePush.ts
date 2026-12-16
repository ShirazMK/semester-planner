import type { SupabaseClient } from "@supabase/supabase-js";
import type { Reminder } from "./reminders";

/** The public half of the VAPID key pair, or null when push is not set up. */
export const vapidPublicKey =
  import.meta.env.VITE_VAPID_PUBLIC_KEY?.trim() || null;

/** Turns the base64url VAPID key into the bytes PushManager expects. */
export function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** Saves this browser's push address for the logged-in user. */
export async function savePushSubscription(
  client: SupabaseClient,
  subscription: PushSubscription,
): Promise<void> {
  const json = subscription.toJSON();
  const { error } = await client.from("push_subscriptions").upsert(
    {
      endpoint: subscription.endpoint,
      p256dh: json.keys?.p256dh,
      auth: json.keys?.auth,
    },
    { onConflict: "endpoint" },
  );
  if (error) throw new Error(error.message);
}

/** Forgets one browser, or every browser of the user when no endpoint is given. */
export async function removePushSubscription(
  client: SupabaseClient,
  userId: string,
  endpoint?: string,
): Promise<void> {
  let query = client.from("push_subscriptions").delete().eq("user_id", userId);
  if (endpoint) query = query.eq("endpoint", endpoint);
  const { error } = await query;
  if (error) throw new Error(error.message);
}

const quote = (id: string) =>
  `"${id.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

/**
 * Hands the server the reminders it should send. Reminders that are no longer
 * needed (e.g. you registered) are removed; ones already sent stay sent.
 */
export async function syncReminders(
  client: SupabaseClient,
  userId: string,
  reminders: Reminder[],
): Promise<void> {
  let stale = client
    .from("reminders")
    .delete()
    .eq("user_id", userId)
    .is("sent_at", null)
    // Stud.IP changes are added by the server, not planned here
    .not("id", "like", "studip:%");
  if (reminders.length > 0)
    stale = stale.not(
      "id",
      "in",
      `(${reminders.map((r) => quote(r.id)).join(",")})`,
    );
  const removed = await stale;
  if (removed.error) throw new Error(removed.error.message);
  if (reminders.length === 0) return;

  const { error } = await client.from("reminders").upsert(
    reminders.map((r) => ({
      id: r.id,
      group_key: r.group,
      send_on: r.sendOn,
      until_on: r.until,
      title: r.title,
      body: r.body,
    })),
    { onConflict: "user_id,id" },
  );
  if (error) throw new Error(error.message);
}
