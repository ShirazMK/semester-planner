import { describe, expect, it } from "vitest";
import { DOCUMENTS, TUCONNECT_URL } from "./documents";

describe("TU documents", () => {
  it("links to TU's own TUconnect portal", () => {
    expect(TUCONNECT_URL).toBe("https://connect.tu-braunschweig.de/");
  });

  it("has unique ids and an official source for every document", () => {
    expect(new Set(DOCUMENTS.map((d) => d.id)).size).toBe(DOCUMENTS.length);
    for (const d of DOCUMENTS)
      expect(d.source.url, d.id).toMatch(
        /^https:\/\/www\.tu-braunschweig\.de\//,
      );
  });

  it("explains how to find a document that has no published menu path", () => {
    for (const d of DOCUMENTS.filter((d) => d.path === null))
      expect(d.note, d.id).toBeTruthy();
  });
});
