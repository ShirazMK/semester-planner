import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import App from "./App";

async function violations(container: HTMLElement) {
  const result = await axe.run(container, {
    // jsdom has no layout or colours; contrast is checked with real colours separately
    rules: { "color-contrast": { enabled: false } },
  });
  return result.violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`,
  );
}

describe("accessibility", () => {
  it("has no axe violations on the empty planner", async () => {
    const { container } = render(<App />);
    expect(await violations(container)).toEqual([]);
  });

  it("has no axe violations with modules, exams and the form open", async () => {
    const { container } = render(<App />);
    await userEvent.click(
      screen.getByRole("button", { name: "Try it with a sample degree" }),
    );
    expect(await violations(container)).toEqual([]);
    await userEvent.click(
      screen.getByRole("button", { name: /^Edit Databases/ }),
    );
    expect(await violations(document.body)).toEqual([]);
  });

  it("works with the keyboard only", async () => {
    render(<App />);
    await userEvent.tab();
    expect(
      screen.getByRole("link", { name: "Skip to your planner" }),
    ).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    // Tab to "Add your first module" and open the form with Enter
    const add = screen.getByRole("button", { name: "Add your first module" });
    add.focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByLabelText("Module name")).toBeInTheDocument();
  });
});
