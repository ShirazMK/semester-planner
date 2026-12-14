import type { User } from "@supabase/supabase-js";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ModuleRow } from "../lib/remoteModules";

// A tiny stand-in for the Supabase client: one table kept in memory
const db = vi.hoisted(() => ({
  rows: [] as ModuleRow[],
  failSelect: false,
  failWrites: false,
}));

vi.mock("../lib/supabase", () => {
  const result = (error: boolean, data: unknown = null) =>
    Promise.resolve(
      error
        ? { data: null, error: { message: "boom" } }
        : { data, error: null },
    );
  const client = {
    from: () => ({
      select: () => ({ order: () => result(db.failSelect, [...db.rows]) }),
      insert: (rows: ModuleRow[]) => {
        if (!db.failWrites) db.rows.push(...rows);
        return result(db.failWrites);
      },
      update: (row: Partial<ModuleRow>) => ({
        eq: (_: string, id: string) => {
          if (!db.failWrites)
            db.rows = db.rows.map((r) => (r.id === id ? { ...r, ...row } : r));
          return result(db.failWrites);
        },
      }),
      delete: () => ({
        eq: (_: string, id: string) => {
          if (!db.failWrites) db.rows = db.rows.filter((r) => r.id !== id);
          return result(db.failWrites);
        },
      }),
    }),
  };
  return { supabase: client, accountsEnabled: true };
});

const { useModules } = await import("./useModules");

const user = { id: "user-1" } as User;
const input = {
  name: "Databases",
  ects: 6,
  semester: 3,
  status: "planned" as const,
};

beforeEach(() => {
  db.rows = [
    {
      id: "a",
      name: "Analysis",
      ects: "9.0",
      semester: 1,
      status: "passed",
      grade: "2.3",
      exam_date: null,
    },
  ];
  db.failSelect = false;
  db.failWrites = false;
});

describe("useModules", () => {
  it("uses localStorage when logged out", () => {
    const { result } = renderHook(() => useModules("signed-out", null));
    expect(result.current.source).toBe("local");
    act(() => result.current.add(input));
    expect(result.current.modules).toHaveLength(1);
    expect(localStorage.getItem("semester-planner:modules")).toContain(
      "Databases",
    );
  });

  it("loads modules from the account when logged in", async () => {
    const { result } = renderHook(() => useModules("signed-in", user));
    expect(result.current.status).toBe("loading");
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.source).toBe("account");
    expect(result.current.modules).toEqual([
      {
        id: "a",
        name: "Analysis",
        ects: 9,
        semester: 1,
        status: "passed",
        grade: 2.3,
      },
    ]);
  });

  it("shows an error and can retry", async () => {
    db.failSelect = true;
    const { result } = renderHook(() => useModules("signed-in", user));
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.loadError).toBe("boom");
    db.failSelect = false;
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.status).toBe("ready"));
  });

  it("adds, updates and deletes in the database", async () => {
    const { result } = renderHook(() => useModules("signed-in", user));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    act(() => result.current.add(input));
    await waitFor(() => expect(db.rows).toHaveLength(2));
    const added = result.current.modules.find((m) => m.name === "Databases")!;
    act(() =>
      result.current.update(added.id, {
        ...input,
        status: "passed",
        grade: 1.7,
      }),
    );
    await waitFor(() =>
      expect(db.rows.find((r) => r.id === added.id)?.grade).toBe(1.7),
    );
    act(() => result.current.remove("a"));
    await waitFor(() => expect(db.rows.map((r) => r.id)).toEqual([added.id]));
  });

  it("undoes a change that could not be saved", async () => {
    const { result } = renderHook(() => useModules("signed-in", user));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    db.failWrites = true;
    act(() => result.current.remove("a"));
    expect(result.current.modules).toHaveLength(0);
    await waitFor(() => expect(result.current.saveError).toMatch(/not saved/));
    expect(result.current.modules).toHaveLength(1);
  });
});
