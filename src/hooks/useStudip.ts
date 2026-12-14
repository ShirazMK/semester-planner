import type { User } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import { isStudipFeedUrl } from "../../supabase/functions/_shared/studip";
import {
  fetchChanges,
  fetchFeedStatus,
  removeFeed,
  saveFeedUrl,
  type FeedStatus,
  type StudipChange,
} from "../lib/remoteStudip";
import { supabase } from "../lib/supabase";
import type { AuthStatus } from "./useAuth";

export interface StudipStore {
  /** "off" without an account: the check runs on the server */
  status: "off" | "loading" | "not-connected" | "connected";
  feed: FeedStatus | null;
  changes: StudipChange[];
  error: string | null;
  /** Returns an error message, or null when saved */
  connect: (url: string) => Promise<string | null>;
  disconnect: () => Promise<void>;
}

interface Loaded {
  userId: string;
  feed: FeedStatus | null;
  changes: StudipChange[];
}

const NONE: StudipChange[] = [];

export function useStudip(
  authStatus: AuthStatus,
  user: User | null,
): StudipStore {
  const online =
    authStatus === "signed-in" && user !== null && supabase !== null;
  const userId = online ? user.id : null;
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId || !supabase) return;
    let active = true;
    Promise.all([fetchFeedStatus(supabase), fetchChanges(supabase)]).then(
      ([feed, changes]) => active && setLoaded({ userId, feed, changes }),
      (e: unknown) =>
        active &&
        setError(e instanceof Error ? e.message : "Could not load Stud.IP."),
    );
    return () => {
      active = false;
    };
  }, [userId, attempt]);

  const connect = useCallback(
    async (url: string) => {
      if (!supabase || !userId) return "Log in first.";
      if (!isStudipFeedUrl(url))
        return "Paste the link from TU Braunschweig's Stud.IP. It starts with https://studip.tu-braunschweig.de/";
      try {
        await saveFeedUrl(supabase, url);
        setError(null);
        setAttempt((n) => n + 1);
        return null;
      } catch (e) {
        return e instanceof Error ? e.message : String(e);
      }
    },
    [userId],
  );

  const disconnect = useCallback(async () => {
    if (!supabase || !userId) return;
    try {
      await removeFeed(supabase, userId);
      setLoaded({ userId, feed: null, changes: [] });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [userId]);

  if (!online) {
    return {
      status: "off",
      feed: null,
      changes: NONE,
      error: null,
      connect,
      disconnect,
    };
  }
  const current = loaded && loaded.userId === userId ? loaded : null;
  return {
    status: !current ? "loading" : current.feed ? "connected" : "not-connected",
    feed: current?.feed ?? null,
    changes: current?.changes ?? NONE,
    error,
    connect,
    disconnect,
  };
}
