import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ImportBanner } from "./ImportBanner";

describe("ImportBanner", () => {
  it("moves the modules", async () => {
    const onMove = vi.fn(async () => {});
    render(<ImportBanner count={3} onMove={onMove} onDismiss={() => {}} />);
    expect(
      screen.getByText(/3 modules saved on this device/),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Move 3 modules" }),
    );
    expect(onMove).toHaveBeenCalledOnce();
  });

  it("keeps the modules and explains when moving fails", async () => {
    const onMove = vi.fn(async () => {
      throw new Error("Network down.");
    });
    render(<ImportBanner count={1} onMove={onMove} onDismiss={() => {}} />);
    await userEvent.click(
      screen.getByRole("button", { name: "Move 1 module" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "still on this device",
    );
  });

  it("can be dismissed", async () => {
    const onDismiss = vi.fn();
    render(
      <ImportBanner count={2} onMove={async () => {}} onDismiss={onDismiss} />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Not now" }));
    expect(onDismiss).toHaveBeenCalled();
  });
});
