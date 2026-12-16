import type { User } from "@supabase/supabase-js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ExamOfficeId, Term } from "../data/tuBraunschweig";
import {
  removePushSubscription,
  savePushSubscription,
  syncReminders,
  keyBytes,
  vapidPublicKey,
} from "../lib/remotePush";
import {
  DEFAULT_REMINDER_SETTINGS,
  dueReminders,
  markSent,
  parseReminderSettings,
  plannedReminders,
  type Reminder,
  type ReminderSettings,
} from "../lib/reminders";
import { readyRegistration, showNotification } from "../lib/serviceWorker";
import {
  parseStringList,
  REMINDERS_KEY,
  REMINDERS_SENT_KEY,
} from "../lib/storage";
import { supabase } from "../lib/supabase";
import type { AuthStatus } from "./useAuth";
import type { Module } from "../types";
import { useLocalStorage } from "./useLocalStorage";

export type Permission = "unsupported" | NotificationPermission;

export interface RemindersStore {
  settings: ReminderSettings;
  permission: Permission;
  /**
   * "on": the server sends reminders to this browser, even when it is closed.
   * "off": it could, once reminders are on. "unavailable": no account, no
   * service worker or push is not set up, so reminders show while it is open.
   */
  push: "unavailable" | "off" | "on";
  /** Everything planned, soonest first */
  upcoming: Reminder[];
  error: string | null;
  busy: boolean;
  enable: () => Promise<void>;
  disable: () => Promise<void>;
  setExamDays: (days: number) => void;
  sendTest: () => Promise<void>;
}

interface Options {
  terms: Term[];
  modules: Module[];
  office: ExamOfficeId | null;
  done: ReadonlySet<string>;
  /** The modules have loaded */
  ready: boolean;
  today: string;
  authStatus: AuthStatus;
  user: User | null;
}

const NONE: string[] = [];

function currentPermission(): Permission {
  return typeof window !== "undefined" && "Notification" in window
    ? Notification.permission
    : "unsupported";
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Reminders as notifications: in this browser, and from the server with an account (#60). */
export function useReminders({
  terms,
  modules,
  office,
  done,
  ready,
  today,
  authStatus,
  user,
}: Options): RemindersStore {
  const [settings, setSettings] = useLocalStorage(
    REMINDERS_KEY,
    DEFAULT_REMINDER_SETTINGS,
    parseReminderSettings,
  );
  const [sent, setSent] = useLocalStorage(
    REMINDERS_SENT_KEY,
    NONE,
    parseStringList,
  );
  const [permission, setPermission] = useState<Permission>(currentPermission);
  /** What this browser can do for the logged-in user, once checked */
  const [pushState, setPushState] = useState<{
    userId: string;
    canPush: boolean;
    subscribed: boolean;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const userId =
    authStatus === "signed-in" && user !== null && supabase !== null
      ? user.id
      : null;
  const checked =
    pushState !== null && pushState.userId === userId ? pushState : null;
  const canPush = vapidPublicKey !== null && checked?.canPush === true;
  const pushOn = canPush && settings.enabled && checked?.subscribed === true;
  const setPushOn = useCallback(
    (subscribed: boolean) =>
      setPushState((state) => state && { ...state, subscribed }),
    [],
  );

  const upcoming = useMemo(
    () =>
      ready
        ? plannedReminders(terms, modules, office, done, settings, today)
        : [],
    [ready, terms, modules, office, done, settings, today],
  );

  // Is server push possible here, and is this browser already subscribed?
  useEffect(() => {
    if (!userId || !vapidPublicKey) return;
    let active = true;
    readyRegistration()
      .then(async (registration) => {
        const possible = registration !== null && "pushManager" in registration;
        const subscription = possible
          ? await registration.pushManager.getSubscription()
          : null;
        if (active)
          setPushState({
            userId,
            canPush: possible,
            subscribed: subscription !== null,
          });
      })
      .catch(
        () =>
          active && setPushState({ userId, canPush: false, subscribed: false }),
      );
    return () => {
      active = false;
    };
  }, [userId]);

  // Without server push: show due reminders while the planner is open
  const showing = useRef(new Set<string>());
  useEffect(() => {
    if (!settings.enabled || permission !== "granted" || pushOn) return;
    const due = dueReminders(upcoming, new Set(sent), today).filter(
      (r) => !showing.current.has(r.id),
    );
    if (due.length === 0) return;
    due.forEach((r) => showing.current.add(r.id));
    Promise.all(
      due.map((r) => showNotification(r.title, { body: r.body, tag: r.group })),
    ).then(
      () => setSent((ids) => markSent(upcoming, due, ids)),
      (e: unknown) => setError(`A reminder could not be shown. ${message(e)}`),
    );
  }, [settings.enabled, permission, pushOn, upcoming, sent, today, setSent]);

  // With server push: keep the server's list in step with the plan
  const synced = useRef<string | null>(null);
  useEffect(() => {
    if (!pushOn || !userId || !supabase || !ready) return;
    const key = JSON.stringify(upcoming);
    if (synced.current === key) return;
    synced.current = key;
    syncReminders(supabase, userId, upcoming).catch((e: unknown) => {
      synced.current = null;
      setError(`Reminders could not be saved for your account. ${message(e)}`);
    });
  }, [pushOn, userId, ready, upcoming]);

  const enable = useCallback(async () => {
    if (!("Notification" in window)) {
      setError("This browser cannot show notifications.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const answer = await Notification.requestPermission();
      setPermission(answer);
      if (answer !== "granted") return;
      setSettings((s) => ({ ...s, enabled: true }));
      if (canPush && supabase && userId && vapidPublicKey) {
        try {
          const registration = (await readyRegistration())!;
          const subscription =
            (await registration.pushManager.getSubscription()) ??
            (await registration.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: keyBytes(vapidPublicKey),
            }));
          await savePushSubscription(supabase, subscription);
          setPushOn(true);
        } catch (e) {
          setError(
            `Reminders work while the planner is open, but not when it is closed. ${message(e)}`,
          );
        }
      }
    } finally {
      setBusy(false);
    }
  }, [canPush, userId, setSettings, setPushOn]);

  const disable = useCallback(async () => {
    setBusy(true);
    setError(null);
    setSettings((s) => ({ ...s, enabled: false }));
    try {
      if (pushOn && supabase && userId) {
        const registration = await readyRegistration();
        const subscription = await registration?.pushManager.getSubscription();
        await subscription?.unsubscribe();
        await removePushSubscription(supabase, userId, subscription?.endpoint);
        await syncReminders(supabase, userId, []);
        synced.current = null;
      }
      setPushOn(false);
    } catch (e) {
      setError(
        `Reminders are off here, but the server was not told. ${message(e)}`,
      );
    } finally {
      setBusy(false);
    }
  }, [pushOn, userId, setSettings, setPushOn]);

  const setExamDays = useCallback(
    (examDays: number) => setSettings((s) => ({ ...s, examDays })),
    [setSettings],
  );

  const sendTest = useCallback(async () => {
    try {
      await showNotification("Reminders are on", {
        body: "This is how the planner will remind you about deadlines and exams.",
        tag: "test",
      });
    } catch (e) {
      setError(`The test reminder could not be shown. ${message(e)}`);
    }
  }, []);

  return {
    settings,
    permission,
    push: !canPush ? "unavailable" : pushOn ? "on" : "off",
    upcoming,
    error,
    busy,
    enable,
    disable,
    setExamDays,
    sendTest,
  };
}
