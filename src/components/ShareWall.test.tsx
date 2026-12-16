import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { Module } from "../types";
import { ShareWall } from "./ShareWall";

const modules: Module[] = [
  {
    id: "a",
    name: "Analysis",
    ects: 10,
    semester: 1,
    status: "passed",
    grade: 1.7,
  },
];

describe("ShareWall", () => {
  it("opens a dialog with the privacy note and the grade option", async () => {
    render(<ShareWall modules={modules} target={180} today="2026-12-16" />);
    await userEvent.click(
      screen.getByRole("button", { name: /Share my wall/ }),
    );
    expect(screen.getByRole("dialog", { name: "Share my wall" })).toBeVisible();
    // jsdom cannot draw on a canvas, so the planner says so instead of failing
    expect(
      await screen.findByText("This browser cannot draw the picture."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no module names and no grades/),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Include my grade average" }),
    );
    expect(screen.getByText(/no module names\./)).toBeInTheDocument();
  });
});
