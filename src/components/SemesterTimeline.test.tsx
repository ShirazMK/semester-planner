import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ExamOfficeId } from "../data/tuBraunschweig";
import { SemesterTimeline } from "./SemesterTimeline";

function Harness({ start = null }: { start?: ExamOfficeId | null }) {
  const [office, setOffice] = useState<ExamOfficeId | null>(start);
  return <SemesterTimeline office={office} onOfficeChange={setOffice} />;
}

/** The "Next up" announcement (the calendar button has its own status) */
const nextUp = () => screen.getByText("Next up").closest('[role="status"]')!;

describe("SemesterTimeline", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-14T10:00:00"));
  });
  afterEach(() => vi.useRealTimers());

  it("shows only general dates until an exam office is chosen", () => {
    render(<Harness />);
    const list = screen.getByRole("list", { name: "Upcoming dates" });
    expect(
      within(list).queryByText(/No registrations are accepted/),
    ).toBeNull();
    expect(nextUp()).toHaveTextContent(
      "Semester fee for summer 2027 (re-registration) is due in 49 days",
    );
    expect(nextUp()).toHaveTextContent("473,36 €");
  });

  it("adds the exam office dates and makes the next one urgent", async () => {
    render(<Harness />);
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Exam office" }),
      "informatik",
    );
    const status = nextUp();
    expect(status).toHaveTextContent("Exam registration opens tomorrow");
    expect(status).toHaveClass("next-up--urgent");
    expect(
      screen.getByText(/Exam dates from the Prüfungsamt Informatik/),
    ).toBeInTheDocument();
  });

  it("says when a date is not announced yet and links every date to its source", () => {
    render(<Harness start="informatik" />);
    expect(screen.getAllByText("Not announced yet").length).toBeGreaterThan(0);
    for (const link of screen.getAllByRole("link")) {
      expect(link).toHaveAttribute(
        "href",
        expect.stringMatching(/^https:\/\/www\.tu-braunschweig\.de\//),
      );
    }
  });

  it("has no axe violations", async () => {
    const { container } = render(<Harness start="fk6" />);
    const result = await axe.run(container, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(result.violations.map((v) => v.id)).toEqual([]);
  });
});
