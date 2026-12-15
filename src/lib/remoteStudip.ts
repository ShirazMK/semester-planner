import type { SupabaseClient } from "@supabase/supabase-js";
import type { ChangeKind } from "../../supabase/functions/_shared/studip";

/** What the browser may know about the saved link: never the link itself. */
export interface FeedStatus {
  checkedAt: string | null;
  lastError: string | null;
}

export interface StudipChange {
  id: string;
  kind: ChangeKind;
  title: string;
  /** Local time "2027-01-12T14:00", or a day "2027-01-12" */
  startsAt: string;
  location: string | null;
  previous: string | null;
}

export async function fetchFeedStatus(
  client: SupabaseClient,
): Promise<FeedStatus | null> {
  const { data, error } = await client
    .from("studip_feeds")
    .select("checked_at, last_error")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data
    ? { checkedAt: data.checked_at, lastError: data.last_error }
    : null;
}

/** Saves or replaces the link. Returns nothing: the link can't be read back. */
export async function saveFeedUrl(
  client: SupabaseClient,
  url: string,
): Promise<void> {
  const { error } = await client
    .from("studip_feeds")
    .upsert({ url: url.trim() }, { onConflict: "user_id" });
  if (error) throw new Error(error.message);
}

export async function removeFeed(
  client: SupabaseClient,
  userId: string,
): Promise<void> {
  const feed = await client.from("studip_feeds").delete().eq("user_id", userId);
  if (feed.error) throw new Error(feed.error.message);
  const changes = await client
    .from("studip_changes")
    .delete()
    .eq("user_id", userId);
  if (changes.error) throw new Error(changes.error.message);
}

export async function fetchChanges(
  client: SupabaseClient,
): Promise<StudipChange[]> {
  const { data, error } = await client
    .from("studip_changes")
    .select("id, kind, title, starts_at, location, previous")
    .order("starts_at");
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    id: row.id,
    kind: row.kind,
    title: row.title,
    startsAt: row.starts_at,
    location: row.location,
    previous: row.previous,
  }));
}
