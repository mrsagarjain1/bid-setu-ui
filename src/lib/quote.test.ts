import { describe, expect, it } from "vitest";
import { findQuote, splitAtQuote } from "./quote";

const PAGE = "Bid Security (ref 1.2.4)\nRs. 35,67,51,000\n\nPerformance Security shall be 5%.";

describe("findQuote", () => {
  it("finds a quote that matches exactly", () => {
    const match = findQuote(PAGE, "Rs. 35,67,51,000");
    expect(match).not.toBeNull();
    expect(PAGE.slice(match!.start, match!.end)).toBe("Rs. 35,67,51,000");
    expect(match!.partial).toBe(false);
  });

  it("ignores differences in spaces and line breaks", () => {
    const match = findQuote(PAGE, "Bid Security (ref 1.2.4) Rs. 35,67,51,000");
    expect(match).not.toBeNull();
    expect(PAGE.slice(match!.start, match!.end)).toBe("Bid Security (ref 1.2.4)\nRs. 35,67,51,000");
  });

  it("ignores letter case", () => {
    expect(findQuote(PAGE, "PERFORMANCE SECURITY SHALL BE 5%")).not.toBeNull();
  });

  it("treats brackets, dots and percent signs as plain characters", () => {
    expect(findQuote(PAGE, "(ref 1.2.4)")).not.toBeNull();
    expect(findQuote("a+b (c)", "a+b (c)")).not.toBeNull();
    expect(findQuote("axb", "a.b")).toBeNull();
  });

  it("falls back to the opening words when the end of the quote differs", () => {
    const text = "The Bidder shall submit the bid security in the form of a bank guarantee issued by a scheduled bank";
    const quote =
      "The Bidder shall submit the bid security in the form of a bank guarantee issued by a nationalised bank in India";
    const match = findQuote(text, quote);
    expect(match).not.toBeNull();
    expect(match!.partial).toBe(true);
  });

  it("returns null when nothing matches", () => {
    expect(findQuote(PAGE, "Liquidated damages")).toBeNull();
    expect(findQuote(PAGE, "   ")).toBeNull();
  });
});

describe("splitAtQuote", () => {
  it("splits the text around the match", () => {
    const match = findQuote(PAGE, "Rs. 35,67,51,000");
    const [before, quoted, after] = splitAtQuote(PAGE, match);
    expect(before + quoted + after).toBe(PAGE);
    expect(quoted).toBe("Rs. 35,67,51,000");
  });

  it("leaves the text whole when there is no match", () => {
    expect(splitAtQuote(PAGE, null)).toEqual([PAGE, "", ""]);
  });
});
