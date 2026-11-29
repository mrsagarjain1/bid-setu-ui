import { describe, expect, it } from "vitest";
import { nodeText, parseSourceNote, removeSection } from "./brief-markdown";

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

describe("nodeText", () => {
  it("joins the text of children", () => {
    expect(nodeText("(RFP, p.1)")).toBe("(RFP, p.1)");
    expect(nodeText(["(RFP, ", "p.1)"])).toBe("(RFP, p.1)");
    expect(nodeText({})).toBe("");
  });
});
