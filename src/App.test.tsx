import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App", () => {
  it("starts with an inviting empty state", () => {
    render(<App />);
    expect(
      screen.getByRole("heading", { name: "Lay your first brick" }),
    ).toBeInTheDocument();
  });

  it("fills the planner with a sample degree", async () => {
    render(<App />);
    await userEvent.click(
      screen.getByRole("button", { name: "Try it with a sample degree" }),
    );
    expect(
      screen.getByRole("heading", { name: "Your semesters" }),
    ).toBeInTheDocument();
    const exams = screen.getByRole("region", { name: "Next exams" });
    expect(within(exams).getAllByRole("article")[0]).toHaveAccessibleName(
      /^Statistics: in 4 days/,
    );
  });

  it("adds a module through the form and saves it", async () => {
    render(<App />);
    await userEvent.click(
      screen.getByRole("button", { name: "Add your first module" }),
    );
    await userEvent.type(
      screen.getByLabelText("Module name"),
      "Linear Algebra",
    );
    await userEvent.type(screen.getByLabelText("ECTS"), "8");
    await userEvent.click(
      screen.getAllByRole("button", { name: "Add module" }).at(-1)!,
    );
    expect(
      screen.getByRole("button", { name: /^Edit Linear Algebra/ }),
    ).toBeInTheDocument();
    expect(localStorage.getItem("semester-planner:modules")).toContain(
      "Linear Algebra",
    );
  });
});
