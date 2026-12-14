import type { ThemeChoice } from "../hooks/useTheme";

const ICONS: Record<ThemeChoice, string> = {
  system: "◐",
  light: "☀",
  dark: "☾",
};
const NAMES: Record<ThemeChoice, string> = {
  system: "System",
  light: "Light",
  dark: "Dark",
};

interface ThemeToggleProps {
  choice: ThemeChoice;
  theme: "light" | "dark";
  onCycle: () => void;
}

export function ThemeToggle({ choice, theme, onCycle }: ThemeToggleProps) {
  const label =
    choice === "system"
      ? `Theme: follows your system (now ${theme})`
      : `Theme: ${NAMES[choice]}`;
  return (
    <button
      type="button"
      className="icon-button"
      onClick={onCycle}
      aria-label={label}
      title={label}
    >
      <span aria-hidden="true">{ICONS[choice]}</span>
    </button>
  );
}
