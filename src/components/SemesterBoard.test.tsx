import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "../App";
import type { Module } from "../types";
import { SemesterBoard } from "./SemesterBoard";

const modules: Module[] = [
  {
    id: "a",
    name: "Analysis",
    ects: 10,
    semester: 1,
    status: "passed",
    grade: 2,
  },
  { id: "b", name: "Databases", ects: 6, semester: 2, status: "planned" },
];

function semesterOf(name: string) {
  const brick = screen.getByRole("button", {
    name: new RegExp(`^Edit ${name}`),
  });
  return brick.closest(".semester")!.querySelector("strong")!.textContent;
}

describe("moving bricks", () => {
  it("moves a brick with Alt + arrow keys and keeps the focus on it", async () => {
    const moved: [string, number][] = [];
    const { rerender } = render(
      <SemesterBoard
        modules={modules}
        onEdit={() => {}}
        onDelete={() => {}}
        onMove={(m, s) => moved.push([m.id, s])}
      />,
    );
    const brick = screen.getByRole("button", { name: /^Edit Databases/ });
    brick.focus();
    await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
    expect(moved).toEqual([["b", 3]]);

    rerender(
      <SemesterBoard
        modules={[modules[0], { ...modules[1], semester: 3 }]}
        onEdit={() => {}}
        onDelete={() => {}}
        onMove={(m, s) => moved.push([m.id, s])}
      />,
    );
    expect(
      screen.getByRole("button", { name: /^Edit Databases/ }),
    ).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Moved Databases to semester 3.",
    );
  });

  it("moves a brick by dragging it onto another semester", () => {
    const moved: [string, number][] = [];
    render(
      <SemesterBoard
        modules={modules}
        onEdit={() => {}}
        onDelete={() => {}}
        onMove={(m, s) => moved.push([m.id, s])}
      />,
    );
    const dataTransfer = {
      setData: () => {},
      effectAllowed: "",
      dropEffect: "",
    };
    const brick = screen
      .getByRole("button", { name: /^Edit Databases/ })
      .closest("li")!;
    fireEvent.dragStart(brick, { dataTransfer });
    // A drop zone for a new semester appears while dragging
    const target = screen
      .getByText("Drop here for a new semester")
      .closest("li")!;
    fireEvent.dragOver(target, { dataTransfer });
    fireEvent.drop(target, { dataTransfer });
    expect(moved).toEqual([["b", 3]]);
  });
});

describe("Balance my plan", () => {
  it("shows the moves first and applies them only on request", async () => {
    render(<App />);
    await userEvent.click(
      screen.getByRole("button", { name: "Try it with a sample degree" }),
    );
    // Make semester 4 heavy: add a 20 ECTS planned module there
    await userEvent.click(
      screen.getAllByRole("button", { name: "Add module" })[0],
    );
    await userEvent.type(screen.getByLabelText("Module name"), "Big Elective");
    await userEvent.type(screen.getByLabelText("ECTS"), "20");
    await userEvent.clear(screen.getByLabelText("Semester"));
    await userEvent.type(screen.getByLabelText("Semester"), "4");
    const dialog = screen.getByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Add module" }),
    );

    await userEvent.click(
      screen.getByRole("button", { name: /Balance my plan/ }),
    );
    const proposal = screen.getByRole("dialog", { name: "Balance my plan" });
    const moves = within(proposal).getAllByRole("listitem");
    expect(moves.length).toBeGreaterThan(0);
    const before = semesterOf("Big Elective");

    await userEvent.click(
      within(proposal).getByRole("button", { name: "Cancel" }),
    );
    expect(semesterOf("Big Elective")).toBe(before);

    await userEvent.click(
      screen.getByRole("button", { name: /Balance my plan/ }),
    );
    await userEvent.click(
      within(screen.getByRole("dialog", { name: "Balance my plan" })).getByRole(
        "button",
        { name: /^Move \d+ modules?$/ },
      ),
    );
    // Every semester from 4 on is now at most 30 ECTS, or holds one module
    for (const total of document.querySelectorAll(".semester__total strong")) {
      const semester = total.closest(".semester")!;
      const count = semester.querySelectorAll(".brick").length;
      if (count > 1) expect(Number(total.textContent)).toBeLessThanOrEqual(30);
    }
  });
});
