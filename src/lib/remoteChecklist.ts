import type { SupabaseClient } from "@supabase/supabase-js";

/** Ids of the items the user ticked. */
export async function fetchChecklist(
  client: SupabaseClient,
): Promise<string[]> {
  const { data, error } = await client.from("checklist").select("item_id");
  if (error) throw new Error(error.message);
  return (data as { item_id: string }[]).map((row) => row.item_id);
}

/** Ticks or unticks one item (user_id is filled in by the database). */
export async function setChecked(
  client: SupabaseClient,
  itemId: string,
  checked: boolean,
): Promise<void> {
  const { error } = checked
    ? await client
        .from("checklist")
        .upsert({ item_id: itemId }, { onConflict: "user_id,item_id" })
    : await client.from("checklist").delete().eq("item_id", itemId);
  if (error) throw new Error(error.message);
}
