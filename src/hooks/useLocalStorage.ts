import { useCallback, useEffect, useRef, useState } from "react";

export type StorageProblem = "blocked" | "full" | null;

function read<T>(key: string, fallback: T, parse: (raw: unknown) => T) {
  try {
    const text = window.localStorage.getItem(key);
    if (text === null) return { value: fallback, problem: null };
    try {
      return { value: parse(JSON.parse(text)), problem: null };
    } catch {
      // Broken JSON: start fresh instead of crashing
      return { value: fallback, problem: null };
    }
  } catch {
    // Storage blocked (private mode, cookies off): keep working in memory
    return { value: fallback, problem: "blocked" as const };
  }
}

/**
 * Like useState, but the value is saved in localStorage and checked with `parse`
 * when it is loaded. If storage is blocked or full, the app keeps working in
 * memory and `problem` says why nothing is saved.
 */
export function useLocalStorage<T>(
  key: string,
  fallback: T,
  parse: (raw: unknown) => T,
) {
  const [initial] = useState(() => read(key, fallback, parse));
  const [value, setValueState] = useState<T>(initial.value);
  const [problem, setProblem] = useState<StorageProblem>(initial.problem);
  const latest = useRef(value);

  const setValue = useCallback(
    (next: T | ((current: T) => T)) => {
      const resolved =
        typeof next === "function"
          ? (next as (current: T) => T)(latest.current)
          : next;
      latest.current = resolved;
      setValueState(resolved);
      try {
        window.localStorage.setItem(key, JSON.stringify(resolved));
      } catch (error) {
        setProblem(
          error instanceof DOMException && error.name === "SecurityError"
            ? "blocked"
            : "full",
        );
      }
    },
    [key],
  );

  // Keep several open tabs in sync
  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key !== key) return;
      const next = read(key, fallback, parse).value;
      latest.current = next;
      setValueState(next);
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key, fallback, parse]);

  return [value, setValue, problem] as const;
}
