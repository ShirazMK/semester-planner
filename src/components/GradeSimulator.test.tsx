import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { Module } from "../types";
import { GradeSimulator } from "./GradeSimulator";

const modules: Module[] = [
  {
    id: "a",
    name: "Analysis",
    ects: 10,
    semester: 1,
    status: "passed",
    grade: 2.0,
  },
  { id: "b", name: "Databases", ects: 10, semester: 3, status: "in-progress" },
];

describe("GradeSimulator", () => {
  it("shows the average with a tried grade and how it changes", async () => {
    render(<GradeSimulator modules={modules} />);
    expect(screen.getByText("Your average now")).toBeInTheDocument();
    expect(screen.getByText("2.00")).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText(/Databases/), "1");
    expect(screen.getByText("1.50")).toBeInTheDocument();
    expect(screen.getByText(/0\.50 better/)).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Clear the grades" }),
    );
    expect(screen.getByText("2.00")).toBeInTheDocument();
  });

  it("answers what the open modules need for a target", async () => {
    render(<GradeSimulator modules={modules} />);
    const goal = screen.getByLabelText(/I want an average of/);
    await userEvent.selectOptions(goal, "1.7");
    expect(
      screen.getByText(/1 open module needs an average of/),
    ).toHaveTextContent("1.40");
    await userEvent.selectOptions(goal, "3");
    expect(screen.getByText(/You are safe/)).toBeInTheDocument();
    await userEvent.selectOptions(goal, "1");
    expect(screen.getByText(/Out of reach/)).toHaveTextContent("1.50");
  });
});
