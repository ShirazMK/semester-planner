import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CHECKLIST_KEY } from "../lib/storage";
import { useChecklist } from "./useChecklist";

describe("useChecklist (in this browser)", () => {
  it("ticks, unticks and remembers items", () => {
    const { result, unmount } = renderHook(() =>
      useChecklist("signed-out", null),
    );
    act(() => result.current.toggle("fee:x"));
    expect(result.current.done.has("fee:x")).toBe(true);
    expect(JSON.parse(localStorage.getItem(CHECKLIST_KEY)!)).toEqual(["fee:x"]);
    unmount();

    const again = renderHook(() => useChecklist("signed-out", null));
    expect(again.result.current.done.has("fee:x")).toBe(true);
    act(() => again.result.current.toggle("fee:x"));
    expect(again.result.current.done.size).toBe(0);
  });
});
