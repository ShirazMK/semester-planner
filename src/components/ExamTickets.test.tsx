import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Module } from "../types";
import { ExamTickets } from "./ExamTickets";

const modules: Module[] = [
  {
    id: "db",
    name: "Databases",
    ects: 6,
    semester: 3,
    status: "in-progress",
    examDate: "2027-02-10",
    registered: true,
  },
  {
    id: "os",
    name: "Operating Systems",
    ects: 8,
    semester: 3,
    status: "in-progress",
    examDate: "2027-02-20",
  },
];

describe("ExamTickets registration", () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ["Date"] }));
  afterEach(() => vi.useRealTimers());

  it("turns an unregistered exam urgent in the last week of registration", () => {
    vi.setSystemTime(new Date("2027-01-12T10:00:00"));
    render(<ExamTickets modules={modules} office="informatik" />);
    const os = screen.getByRole("article", { name: /^Operating Systems/ });
    expect(os).toHaveAccessibleName(/Register by/);
    expect(os.closest("li")).toHaveClass("ticket-wrap--urgent");
    const db = screen.getByRole("article", { name: /^Databases/ });
    expect(db).toHaveAccessibleName(/Registered\. (Study day|Start studying)/);
    expect(db.closest("li")).not.toHaveClass("ticket-wrap--urgent");
  });

  it("stays calm earlier and without an exam office", () => {
    vi.setSystemTime(new Date("2026-12-20T10:00:00"));
    const { unmount } = render(
      <ExamTickets modules={modules} office="informatik" />,
    );
    expect(
      screen.getByRole("article", { name: /^Operating Systems/ }),
    ).toHaveAccessibleName(/Not registered yet\. Start studying/);
    unmount();

    vi.setSystemTime(new Date("2027-01-12T10:00:00"));
    render(<ExamTickets modules={modules} />);
    expect(document.querySelector(".ticket-wrap--urgent")).toBeNull();
  });
});

describe("ExamTickets study countdown", () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ["Date"] }));
  afterEach(() => vi.useRealTimers());

  it("shows the study day with a progress bar and lets you change the days", () => {
    vi.setSystemTime(new Date("2027-02-12T10:00:00"));
    const changes: [string, number][] = [];
    render(
      <ExamTickets
        modules={modules}
        onStudyDaysChange={(m, d) => changes.push([m.id, d])}
      />,
    );
    const os = screen.getByRole("article", { name: /^Operating Systems/ });
    expect(os).toHaveTextContent("Study day 7 of 14");
    expect(
      screen.getByRole("progressbar", { name: "Operating Systems study days" }),
    ).toHaveAttribute("aria-valuenow", "6");
    fireEvent.change(
      screen.getByRole("combobox", {
        name: "Days to study for Operating Systems",
      }),
      { target: { value: "21" } },
    );
    expect(changes.at(-1)).toEqual([
      modules.find((m) => m.name === "Operating Systems")!.id,
      21,
    ]);
  });
});
