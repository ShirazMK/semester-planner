import { render, screen } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { DocumentsPanel } from "./DocumentsPanel";

describe("DocumentsPanel", () => {
  it("sends every document to TUconnect and names it for screen readers", () => {
    render(<DocumentsPanel />);
    const open = screen.getAllByRole("link", { name: /^Open TUconnect/ });
    expect(open).toHaveLength(3);
    for (const link of open)
      expect(link).toHaveAttribute(
        "href",
        "https://connect.tu-braunschweig.de/",
      );
    expect(
      screen.getByRole("link", {
        name: /for your certificate of enrolment \(opens in a new tab\)/,
      }),
    ).toBeInTheDocument();
  });

  it("reads the menu path as steps", () => {
    render(<DocumentsPanel />);
    expect(
      screen.getAllByText(/In TUconnect:/)[0].parentElement,
    ).toHaveTextContent("In TUconnect: My studies→, then Student services");
  });

  it("has no axe violations", async () => {
    const { container } = render(<DocumentsPanel />);
    const result = await axe.run(container, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(result.violations.map((v) => v.id)).toEqual([]);
  });
});
