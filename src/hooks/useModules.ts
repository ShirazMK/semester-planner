import type { User } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import { newId } from "../lib/id";
import {
  deleteModule,
  fetchModules,
  insertModules,
  updateModule,
} from "../lib/remoteModules";
import { MODULES_KEY, parseModules } from "../lib/storage";
import { supabase } from "../lib/supabase";
import type { Module, ModuleInput } from "../types";
import type { AuthStatus } from "./useAuth";
import { useLocalStorage, type StorageProblem } from "./useLocalStorage";

const NO_MODULES: Module[] = [];

export interface ModulesStore {
  /** Where the modules live right now */
  source: "local" | "account";
  status: "loading" | "ready" | "error";
  modules: Module[];
  /** Why loading failed */
  loadError: string | null;
  /** Why the last change could not be saved */
  saveError: string | null;
  storageProblem: StorageProblem;
  retry: () => void;
  dismissSaveError: () => void;
  add: (input: ModuleInput) => void;
  update: (id: string, input: ModuleInput) => void;
  remove: (id: string) => void;
  /** Modules saved in this browser, also while logged in */
  localModules: Module[];
  clearLocal: () => void;
  /** Copies modules into the account and reloads it */
  importIntoAccount: (modules: Module[]) => Promise<void>;
}

interface RemoteState {
  key: string;
  modules: Module[];
  error: string | null;
}

function message(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error);
  return /failed to fetch|network/i.test(text)
    ? "Could not reach the server. Check your connection."
    : text;
}

/**
 * All modules of the planner. Logged in, they live in Supabase; otherwise in
 * localStorage. Components don't need to know which.
 */
export function useModules(
  authStatus: AuthStatus,
  user: User | null,
): ModulesStore {
  const [local, setLocal, storageProblem] = useLocalStorage(
    MODULES_KEY,
    NO_MODULES,
    parseModules,
  );
  const [remote, setRemote] = useState<RemoteState | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);

  const online =
    authStatus === "signed-in" && user !== null && supabase !== null;
  const key = online ? `${user.id}:${attempt}` : null;

  useEffect(() => {
    if (!key || !supabase) return;
    let active = true;
    fetchModules(supabase).then(
      (modules) => active && setRemote({ key, modules, error: null }),
      (error) =>
        active && setRemote({ key, modules: [], error: message(error) }),
    );
    return () => {
      active = false;
    };
  }, [key]);

  const current = remote && remote.key === key ? remote : null;

  /** Change the list right away, then save; undo the change if saving fails. */
  const optimistic = useCallback(
    (change: (list: Module[]) => Module[], save: () => Promise<void>) => {
      let before: Module[] = [];
      setRemote((state) => {
        if (!state) return state;
        before = state.modules;
        return { ...state, modules: change(state.modules) };
      });
      save().catch((error) => {
        setRemote((state) => (state ? { ...state, modules: before } : state));
        setSaveError(`Your change was not saved. ${message(error)}`);
      });
    },
    [],
  );

  const add = useCallback(
    (input: ModuleInput) => {
      const module = { ...input, id: newId() };
      if (!online) return setLocal((list) => [...list, module]);
      optimistic(
        (list) => [...list, module],
        () => insertModules(supabase!, [module]),
      );
    },
    [online, optimistic, setLocal],
  );

  const update = useCallback(
    (id: string, input: ModuleInput) => {
      const module = { ...input, id };
      const change = (list: Module[]) =>
        list.map((m) => (m.id === id ? module : m));
      if (!online) return setLocal(change);
      optimistic(change, () => updateModule(supabase!, module));
    },
    [online, optimistic, setLocal],
  );

  const remove = useCallback(
    (id: string) => {
      const change = (list: Module[]) => list.filter((m) => m.id !== id);
      if (!online) return setLocal(change);
      optimistic(change, () => deleteModule(supabase!, id));
    },
    [online, optimistic, setLocal],
  );

  const importIntoAccount = useCallback(async (modules: Module[]) => {
    if (!supabase) return;
    // New ids, so importing twice never clashes with rows that already exist
    await insertModules(
      supabase,
      modules.map((m) => ({ ...m, id: newId() })),
    );
    setAttempt((n) => n + 1);
  }, []);

  if (!online) {
    return {
      source: "local",
      status: authStatus === "loading" ? "loading" : "ready",
      modules: local,
      loadError: null,
      saveError: null,
      storageProblem,
      retry: () => {},
      dismissSaveError: () => setSaveError(null),
      add,
      update,
      remove,
      localModules: local,
      clearLocal: () => setLocal([]),
      importIntoAccount,
    };
  }

  return {
    source: "account",
    status: current === null ? "loading" : current.error ? "error" : "ready",
    modules: current?.modules ?? NO_MODULES,
    loadError: current?.error ?? null,
    saveError,
    storageProblem,
    retry: () => setAttempt((n) => n + 1),
    dismissSaveError: () => setSaveError(null),
    add,
    update,
    remove,
    localModules: local,
    clearLocal: () => setLocal([]),
    importIntoAccount,
  };
}
