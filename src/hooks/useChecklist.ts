import type { User } from "@supabase/supabase-js";
import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchChecklist, setChecked } from "../lib/remoteChecklist";
import { CHECKLIST_KEY, parseStringList } from "../lib/storage";
import { supabase } from "../lib/supabase";
import type { AuthStatus } from "./useAuth";
import { useLocalStorage } from "./useLocalStorage";

const NONE: string[] = [];

export interface ChecklistStore {
  done: ReadonlySet<string>;
  toggle: (itemId: string) => void;
  /** Why the last tick could not be saved */
  error: string | null;
}

/**
 * The ticked checklist items. Logged in, they live in the account; otherwise
 * in this browser, like the modules.
 */
export function useChecklist(
  authStatus: AuthStatus,
  user: User | null,
): ChecklistStore {
  const [local, setLocal] = useLocalStorage(
    CHECKLIST_KEY,
    NONE,
    parseStringList,
  );
  const [remote, setRemote] = useState<{
    userId: string;
    ids: string[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const online =
    authStatus === "signed-in" && user !== null && supabase !== null;
  const userId = online ? user.id : null;

  useEffect(() => {
    if (!userId || !supabase) return;
    let active = true;
    fetchChecklist(supabase).then(
      (ids) => active && setRemote({ userId, ids }),
      (e: unknown) =>
        active && setError(`Your checklist could not be loaded. ${String(e)}`),
    );
    return () => {
      active = false;
    };
  }, [userId]);

  const ids = online
    ? remote && remote.userId === userId
      ? remote.ids
      : NONE
    : local;
  const done = useMemo(() => new Set(ids), [ids]);

  const toggle = useCallback(
    (itemId: string) => {
      const change = (list: string[]) =>
        list.includes(itemId)
          ? list.filter((id) => id !== itemId)
          : [...list, itemId];
      if (!online) return setLocal(change);

      // Show the tick right away; undo it if saving fails
      const checked = !done.has(itemId);
      setRemote((state) => state && { ...state, ids: change(state.ids) });
      setError(null);
      setChecked(supabase!, itemId, checked).catch((e: unknown) => {
        setRemote((state) => state && { ...state, ids: change(state.ids) });
        setError(
          `Your tick was not saved. ${e instanceof Error ? e.message : String(e)}`,
        );
      });
    },
    [online, done, setLocal],
  );

  return { done, toggle, error };
}
