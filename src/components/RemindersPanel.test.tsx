import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../App";

/** A stand-in for the browser's Notification API, which jsdom lacks. */
function fakeNotifications(answer: NotificationPermission) {
  const shown: { title: string; body?: string }[] = [];
  const Fake = vi.fn(function (title: string, options?: NotificationOptions) {
    shown.push({ title, body: options?.body });
  }) as unknown as typeof Notification & { permission: string };
  Object.assign(Fake, {
    permission: "default",
    requestPermission: vi.fn(async () => {
      (Fake as { permission: string }).permission = answer;
      return answer;
    }),
  });
  vi.stubGlobal("Notification", Fake);
  return shown;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

async function openSample() {
  render(<App />);
  await userEvent.click(
    screen.getByRole("button", { name: "Try it with a sample degree" }),
  );
}

describe("Reminders panel", () => {
  it("says so when the browser cannot show notifications", async () => {
    await openSample();
    expect(
      screen.getByText(/This browser cannot show notifications/),
    ).toBeInTheDocument();
  });

  it("asks for permission, turns on and sends a test reminder", async () => {
    const shown = fakeNotifications("granted");
    await openSample();
    const toggle = screen.getByRole("checkbox", { name: "Remind me" });
    expect(toggle).not.toBeChecked();
    expect(screen.getByText(/Off\. Nothing is sent/)).toBeInTheDocument();

    await userEvent.click(toggle);
    expect(toggle).toBeChecked();
    expect(
      screen.getByText("They show when the planner is open in this browser."),
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Send a test reminder" }),
    );
    expect(shown.at(-1)?.title).toBe("Reminders are on");
  });

  it("stays off and explains when notifications are blocked", async () => {
    fakeNotifications("denied");
    await openSample();
    await userEvent.click(screen.getByRole("checkbox", { name: "Remind me" }));
    const toggle = screen.getByRole("checkbox", { name: "Remind me" });
    expect(toggle).not.toBeChecked();
    expect(toggle).toBeDisabled();
    expect(screen.getByText(/Notifications are blocked/)).toBeInTheDocument();
  });

  it("lists what is coming up and follows the chosen exam days", async () => {
    const shown = fakeNotifications("granted");
    await openSample();
    const panel = screen
      .getByRole("heading", { name: "Reminders" })
      .closest("section")!;
    expect(panel).toHaveTextContent("Coming up");
    await userEvent.selectOptions(
      screen.getByLabelText("Exam reminders"),
      "14",
    );
    expect(screen.getByLabelText("Exam reminders")).toHaveValue("14");
    expect(shown).toEqual([]);
    // Turned on: the sample's exams within 2 weeks are due now, each shown once
    await userEvent.click(screen.getByRole("checkbox", { name: "Remind me" }));
    // Only exams: the fee and registration depend on today's real date
    const titles = () =>
      shown.map((n) => n.title).filter((t) => t.includes(" exam on "));
    await vi.waitFor(() => expect(titles()).toHaveLength(2));
    expect(titles().join()).toMatch(/Statistics exam on .*Databases exam on/);
    await userEvent.selectOptions(
      screen.getByLabelText("Exam reminders"),
      "14",
    );
    expect(titles()).toHaveLength(2);
  });
});
