import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { describe, expect, it, vi } from "vitest";
import type { StudipStore } from "../hooks/useStudip";
import { StudipPanel } from "./StudipPanel";

function store(over: Partial<StudipStore> = {}): StudipStore {
  return {
    status: "not-connected",
    feed: null,
    changes: [],
    error: null,
    connect: vi.fn(async () => null),
    disconnect: vi.fn(async () => {}),
    ...over,
  };
}

const rules = { "color-contrast": { enabled: false } };

describe("StudipPanel", () => {
  it("asks to log in without an account", async () => {
    const onLogIn = vi.fn();
    render(
      <StudipPanel
        studip={store({ status: "off" })}
        accountsEnabled
        onLogIn={onLogIn}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Log in to connect Stud.IP" }),
    );
    expect(onLogIn).toHaveBeenCalled();
  });

  it("explains the steps and saves the link", async () => {
    const studip = store();
    const { container } = render(
      <StudipPanel studip={studip} accountsEnabled onLogIn={() => {}} />,
    );
    expect(screen.getByText("Share calendar")).toBeInTheDocument();
    const field = screen.getByLabelText("Your Stud.IP calendar link");
    expect(field).toHaveAccessibleDescription(/kept only on the server/);
    expect((await axe.run(container, { rules })).violations).toEqual([]);

    await userEvent.type(
      field,
      "https://studip.tu-braunschweig.de/dispatch.php/ical/abc",
    );
    await userEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect(studip.connect).toHaveBeenCalledWith(
      "https://studip.tu-braunschweig.de/dispatch.php/ical/abc",
    );
    expect(field).toHaveValue("");
  });

  it("shows why a link was refused, next to the field", async () => {
    const studip = store({
      connect: vi.fn(
        async () => "Paste the link from TU Braunschweig's Stud.IP.",
      ),
    });
    render(<StudipPanel studip={studip} accountsEnabled onLogIn={() => {}} />);
    const field = screen.getByLabelText("Your Stud.IP calendar link");
    await userEvent.type(field, "https://example.com/feed");
    await userEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Stud.IP");
    expect(field).toHaveAttribute("aria-invalid", "true");
  });

  it("shows the last check and removes the link after confirming", async () => {
    const studip = store({
      status: "connected",
      feed: { checkedAt: "2026-12-15T09:30:00Z", lastError: null },
    });
    const { container } = render(
      <StudipPanel studip={studip} accountsEnabled onLogIn={() => {}} />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Connected.");
    expect((await axe.run(container, { rules })).violations).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Remove link" }));
    await userEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(studip.disconnect).toHaveBeenCalled();
  });

  it("says plainly when the last check failed", () => {
    render(
      <StudipPanel
        studip={store({
          status: "connected",
          feed: {
            checkedAt: "2026-12-15T09:30:00Z",
            lastError: "Stud.IP no longer accepts this link.",
          },
        })}
        accountsEnabled
        onLogIn={() => {}}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Last check failed: Stud.IP no longer accepts this link.",
    );
  });
});
