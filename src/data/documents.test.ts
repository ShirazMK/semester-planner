import { describe, expect, it } from "vitest";
import { TUCONNECT_PAGES, TUCONNECT_URL } from "./documents";

describe("TUconnect pages", () => {
  it("links to TU's own TUconnect portal", () => {
    expect(TUCONNECT_URL).toBe("https://connect.tu-braunschweig.de/");
  });

  it("has unique ids, a path from the start page and official sources", () => {
    expect(new Set(TUCONNECT_PAGES.map((p) => p.id)).size).toBe(
      TUCONNECT_PAGES.length,
    );
    for (const p of TUCONNECT_PAGES) {
      expect(p.path[0], p.id).toBe("Startseite");
      expect(p.documents.length, p.id).toBeGreaterThan(0);
      for (const s of p.sources)
        expect(s.url, p.id).toMatch(/^https:\/\/www\.tu-braunschweig\.de\//);
    }
  });

  it("lists each document once, on the page where it is", () => {
    const names = TUCONNECT_PAGES.flatMap((p) =>
      p.documents.map((d) => d.german),
    );
    expect(new Set(names).size).toBe(names.length);
    const leistungen = TUCONNECT_PAGES.find((p) => p.id === "leistungen")!;
    expect(leistungen.documents.map((d) => d.german)).toContain(
      "Notenspiegel (Bestandene Module | Deutsch)",
    );
  });
});
