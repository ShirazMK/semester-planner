import { useEffect, useState } from "react";
import { useLocalStorage } from "./useLocalStorage";

export type ThemeChoice = "system" | "light" | "dark";
export const THEME_KEY = "semester-planner:theme";

function parseTheme(raw: unknown): ThemeChoice {
  return raw === "light" || raw === "dark" ? raw : "system";
}

const darkQuery = () => window.matchMedia?.("(prefers-color-scheme: dark)");

/** Light or dark mode: follows the system until the user picks one, which is remembered. */
export function useTheme() {
  const [choice, setChoice] = useLocalStorage<ThemeChoice>(
    THEME_KEY,
    "system",
    parseTheme,
  );
  const [systemDark, setSystemDark] = useState(
    () => darkQuery()?.matches ?? false,
  );

  useEffect(() => {
    const query = darkQuery();
    if (!query) return;
    const onChange = (event: MediaQueryListEvent) =>
      setSystemDark(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const theme = choice === "system" ? (systemDark ? "dark" : "light") : choice;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#15131b" : "#f4efe6");
  }, [theme]);

  const next: Record<ThemeChoice, ThemeChoice> = {
    system: "light",
    light: "dark",
    dark: "system",
  };

  return { choice, theme, cycle: () => setChoice(next[choice]) } as const;
}
