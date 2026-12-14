import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseModules } from "../lib/storage";
import { useLocalStorage } from "./useLocalStorage";

afterEach(() => vi.restoreAllMocks());

describe("useLocalStorage", () => {
  it("loads, updates and saves a value", () => {
    localStorage.setItem("key", JSON.stringify(5));
    const { result } = renderHook(() => useLocalStorage("key", 0, Number));
    expect(result.current[0]).toBe(5);
    act(() => result.current[1]((n) => n + 1));
    expect(result.current[0]).toBe(6);
    expect(localStorage.getItem("key")).toBe("6");
  });

  it("survives broken JSON", () => {
    localStorage.setItem("modules", "{not json");
    const { result } = renderHook(() =>
      useLocalStorage("modules", [], parseModules),
    );
    expect(result.current[0]).toEqual([]);
    expect(result.current[2]).toBeNull();
  });

  it("keeps working in memory when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    const { result } = renderHook(() => useLocalStorage("key", 1, Number));
    expect(result.current[0]).toBe(1);
    expect(result.current[2]).toBe("blocked");
    act(() => result.current[1](2));
    expect(result.current[0]).toBe(2);
  });

  it("reports a full storage", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    const { result } = renderHook(() => useLocalStorage("key", 1, Number));
    act(() => result.current[1](2));
    expect(result.current[0]).toBe(2);
    expect(result.current[2]).toBe("full");
  });
});
