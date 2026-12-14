import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { THEME_KEY, useTheme } from "./useTheme";

describe("useTheme", () => {
  it("follows the system by default", () => {
    const { result } = renderHook(() => useTheme());
    expect(result.current.choice).toBe("system");
    expect(document.documentElement.dataset.theme).toBe(result.current.theme);
  });

  it("cycles system → light → dark and remembers the choice", () => {
    const { result } = renderHook(() => useTheme());
    act(() => result.current.cycle());
    expect(result.current.theme).toBe("light");
    act(() => result.current.cycle());
    expect(result.current.theme).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem(THEME_KEY)).toBe('"dark"');
  });

  it("loads a saved choice", () => {
    localStorage.setItem(THEME_KEY, '"dark"');
    const { result } = renderHook(() => useTheme());
    expect(result.current.choice).toBe("dark");
  });
});
