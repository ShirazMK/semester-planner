import { render, screen } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { DocumentsPanel } from "./DocumentsPanel";

describe("DocumentsPanel", () => {
  it("has one card per TUconnect page, each opening the start page", () => {
    render(<DocumentsPanel />);
    const open = screen.getAllByRole("link", {
      name: /^Open TUconnect start page/,
    });
    expect(open).toHaveLength(2);
    for (const link of open)
      expect(link).toHaveAttribute(
        "href",
        "https://connect.tu-braunschweig.de/",
      );
    expect(
      screen.getByRole("link", { name: /then click Leistungen/ }),
    ).toBeInTheDocument();
  });

  it("says plainly that TUconnect always starts on its start page", () => {
    render(<DocumentsPanel />);
    expect(
      screen.getByText(/always starts on its start page/),
    ).toBeInTheDocument();
  });

  it("reads the clicks as steps, and lists the documents on each page", () => {
    render(<DocumentsPanel />);
    expect(
      screen.getAllByText(/In TUconnect:/)[0].parentElement,
    ).toHaveTextContent(
      "In TUconnect: Startseite→, then Quicklinks: Leistungen→, then Bescheinigungen",
    );
    expect(
      screen.getByText("Notenspiegel (Bestandene Module | Englisch)"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Immatrikulationsbescheinigung"),
    ).toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const { container } = render(<DocumentsPanel />);
    const result = await axe.run(container, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(result.violations.map((v) => v.id)).toEqual([]);
  });
});
