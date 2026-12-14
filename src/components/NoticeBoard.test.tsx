import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import type { Notice } from "../lib/notices";
import { NoticeBoard, NoticeStamp } from "./NoticeBoard";

const notices: Notice[] = [
  {
    id: "closing",
    kind: "deadline",
    urgent: true,
    title: "Exam registration closes in 2 days",
    body: "Not registered yet: Databases.",
    from: "Your checklist",
  },
  {
    id: "room",
    kind: "room",
    urgent: false,
    title: "Statistics moved to PK 2.2",
    from: "Stud.IP",
  },
];

function Harness() {
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState(false);
  const unread = notices.filter((n) => !seen.has(n.id)).length;
  return (
    <>
      <NoticeStamp count={unread} urgent onOpen={() => setOpen(true)} />
      <NoticeBoard
        notices={notices}
        seen={seen}
        onSeen={(id) => setSeen((s) => new Set(s).add(id))}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}

describe("NoticeBoard", () => {
  it("shows a calm strip with the first notice, not a pop-up", () => {
    render(<Harness />);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Site notice" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Exam registration closes in 2 days", {
        selector: ".notice-strip strong",
      }),
    ).toBeVisible();
    expect(screen.getByText(/1 more/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Read all" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("opens from the header stamp and files notes away", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "2 unread notices" }));
    expect(screen.getByRole("button", { name: "Close" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(
      screen.getByRole("heading", {
        name: "Urgent: Exam registration closes in 2 days",
      }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: "Got it: Exam registration closes in 2 days",
      }),
    );
    expect(screen.getByText("Noted")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "1 unread notice" }),
    ).toBeInTheDocument();
    // Focus moves on to the next note instead of getting lost
    await new Promise((r) => requestAnimationFrame(r));
    expect(
      screen.getByRole("button", {
        name: "Got it: Statistics moved to PK 2.2",
      }),
    ).toHaveFocus();

    await user.click(
      screen.getByRole("button", {
        name: "Got it: Statistics moved to PK 2.2",
      }),
    );
    expect(screen.getByText("All caught up")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /unread/ })).toBeNull();
  });

  it("disappears once everything is read and the board is closed", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Read all" }));
    for (const title of [
      "Exam registration closes in 2 days",
      "Statistics moved to PK 2.2",
    ])
      await user.click(
        screen.getByRole("button", { name: `Got it: ${title}` }),
      );
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("heading", { name: "Site notice" })).toBeNull();
  });

  it("has no axe violations, open or closed", async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    const rules = { "color-contrast": { enabled: false } };
    expect((await axe.run(container, { rules })).violations).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Read all" }));
    expect((await axe.run(container, { rules })).violations).toEqual([]);
  });
});
