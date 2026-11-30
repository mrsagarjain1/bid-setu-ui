import { describe, expect, it } from "vitest";
import { extractSection, nodeText, parseSourceNote, removeSection } from "./brief-markdown";

describe("parseSourceNote", () => {
  it("reads the document and page", () => {
    expect(parseSourceNote("(RFP, p.50)")).toEqual({ label: "RFP", page: 50 });
    expect(parseSourceNote("(Corrigendum No. 2, p.1)")).toEqual({ label: "Corrigendum No. 2", page: 1 });
    expect(parseSourceNote("(RFP (rfp_36_29.pdf), p.7)")).toEqual({ label: "RFP (rfp_36_29.pdf)", page: 7 });
  });

  it("leaves other italic text alone", () => {
    expect(parseSourceNote("(check the portal)")).toBeNull();
    expect(parseSourceNote("RFP, p.50")).toBeNull();
    expect(parseSourceNote("(RFP, p.0)")).toBeNull();
  });
});

describe("removeSection", () => {
  const md = "# Title\n\n## Key terms\n\n- a\n\n## Watch out\n\n- **Check:** x\n\n### detail\n\ntext\n\n## Corrigenda\n\n- c\n";

  it("drops the named section up to the next section", () => {
    const out = removeSection(md, "Watch out");
    expect(out).not.toContain("Watch out");
    expect(out).not.toContain("**Check:**");
    expect(out).not.toContain("detail");
    expect(out).toContain("## Key terms");
    expect(out).toContain("## Corrigenda");
    expect(out).toContain("- c");
  });

  it("leaves the text alone when the section is not there", () => {
    expect(removeSection("# T\n\n## A\n\nx\n", "Watch out")).toBe("# T\n\n## A\n\nx\n");
  });
});

describe("extractSection", () => {
  const md =
    "# Title\n\n## Key terms\n\n- a\n\n## Corrigenda\n\n### Corrigendum 1, issued 5 Oct 2026\n- x _(Corrigendum-I, p.1)_\n\n### Notice, issued 23 Oct 2026\n- y\n\n## Watch out\n\n- z\n";

  it("returns the text under the heading, with its ### parts and without the heading line", () => {
    const out = extractSection(md, "Corrigenda");
    expect(out).toBe("### Corrigendum 1, issued 5 Oct 2026\n- x _(Corrigendum-I, p.1)_\n\n### Notice, issued 23 Oct 2026\n- y\n");
    expect(out).not.toContain("## Corrigenda");
    expect(out).not.toContain("Key terms");
    expect(out).not.toContain("Watch out");
  });

  it("ignores the case of the heading", () => {
    expect(extractSection(md, "corrigenda")).not.toBeNull();
  });

  it("returns null when the brief has no such section or it is empty", () => {
    expect(extractSection("# T\n\n## A\n\nx\n", "Corrigenda")).toBeNull();
    expect(extractSection("# T\n\n## Corrigenda\n\n## Watch out\n\n- z\n", "Corrigenda")).toBeNull();
  });

  it("reads a section that is the last one", () => {
    expect(extractSection("# T\n\n## Corrigenda\n\n### One\n- a\n", "Corrigenda")).toBe("### One\n- a\n");
  });
});

describe("nodeText", () => {
  it("joins the text of children", () => {
    expect(nodeText("(RFP, p.1)")).toBe("(RFP, p.1)");
    expect(nodeText(["(RFP, ", "p.1)"])).toBe("(RFP, p.1)");
    expect(nodeText({})).toBe("");
  });
});
