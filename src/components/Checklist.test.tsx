import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Module } from "../types";
import { Checklist } from "./Checklist";

const modules: Module[] = [
  { id: "db", name: "Databases", ects: 5, semester: 3, status: "in-progress" },
  {
    id: "an",
    name: "Analysis",
    ects: 10,
    semester: 1,
    status: "passed",
    grade: 2,
  },
];

function Harness() {
  const [list, setList] = useState(modules);
  const [done, setDone] = useState<Set<string>>(new Set());
  return (
    <Checklist
      modules={list}
      office="informatik"
      done={done}
      onToggle={(item) =>
        item.module
          ? setList((all) =>
              all.map((m) =>
                m.id === item.module!.id
                  ? { ...m, registered: !m.registered }
                  : m,
              ),
            )
          : setDone((set) => new Set(set).add(item.id))
      }
      error={null}
    />
  );
}

describe("Checklist", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    // Two days before exam registration closes
    vi.setSystemTime(new Date("2027-01-13T10:00:00"));
  });
  afterEach(() => vi.useRealTimers());

  it("lists the fee and the exams still ahead, not passed modules", () => {
    render(<Harness />);
    expect(
      screen.getByRole("checkbox", { name: /Register for Databases/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: /Pay the semester fee/ }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Register for Analysis/)).toBeNull();
    expect(screen.getByText("2 to do")).toBeInTheDocument();
  });

  it("warns calmly until the item is ticked", async () => {
    render(<Harness />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Registration closes in 2 days and 1 exam is not ticked yet.",
    );
    await userEvent.click(
      screen.getByRole("checkbox", { name: /Register for Databases/ }),
    );
    expect(
      screen.getByRole("checkbox", { name: /Register for Databases/ }),
    ).toBeChecked();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(screen.getByText("1 to do")).toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const { container } = render(<Harness />);
    const result = await axe.run(container, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(result.violations.map((v) => v.id)).toEqual([]);
  });
});
