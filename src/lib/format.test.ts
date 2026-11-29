import { describe, expect, it } from "vitest";
import {
  closingLabel,
  closingTone,
  firstLines,
  formatBytes,
  formatDay,
  formatInrFull,
  formatInrShort,
  formatIst,
  formatMonths,
  plural,
} from "./format";

describe("formatIst", () => {
  it("shows the date and time in Indian time", () => {
    expect(formatIst("2026-12-16T09:30:00Z")).toBe("16 Dec 2026, 3:00 pm IST");
  });

  it("shows only the date when the document gives no time", () => {
    expect(formatIst("2026-12-16T09:30:00Z", false)).toBe("16 Dec 2026");
  });

  it("says so when there is no date", () => {
    expect(formatIst(null)).toBe("Not stated");
    expect(formatIst("not a date")).toBe("Not stated");
  });

  it("turns a calendar day into a date", () => {
    expect(formatDay("2026-11-09")).toBe("9 Nov 2026");
    expect(formatDay(null)).toBe("Not stated");
    expect(formatDay("later")).toBe("later");
  });

  it("writes September as Sep, as the API does", () => {
    expect(formatIst("2026-09-09T18:30:00Z", false)).toBe("10 Sep 2026");
    expect(formatDay("2026-09-10")).toBe("10 Sep 2026");
  });

  it("uses the Indian day and a 12-hour clock around midnight and noon", () => {
    expect(formatIst("2026-12-10T18:30:00Z")).toBe("11 Dec 2026, 12:00 am IST");
    expect(formatIst("2026-12-10T06:30:00Z")).toBe("10 Dec 2026, 12:00 pm IST");
    expect(formatIst("2026-12-10T05:30:00Z")).toBe("10 Dec 2026, 11:00 am IST");
  });
});

describe("rupee amounts", () => {
  it("groups digits the Indian way", () => {
    expect(formatInrFull(356751000)).toBe("₹ 35,67,51,000");
  });

  it("uses crore and lakh for large amounts", () => {
    expect(formatInrShort(356751000)).toBe("₹ 35.68 Cr");
    expect(formatInrShort(35675100000)).toBe("₹ 3,567.51 Cr");
    expect(formatInrShort(425000)).toBe("₹ 4.25 lakh");
    expect(formatInrShort(5000)).toBe("₹ 5,000");
  });
});

describe("small helpers", () => {
  it("writes periods in words", () => {
    expect(formatMonths(1)).toBe("1 month");
    expect(formatMonths(60)).toBe("60 months");
  });

  it("counts things in words", () => {
    expect(plural(1, "page")).toBe("1 page");
    expect(plural(2, "page")).toBe("2 pages");
    expect(plural(0, "passage")).toBe("0 passages");
    expect(plural(1, "child", "children")).toBe("1 child");
  });

  it("writes file sizes", () => {
    expect(formatBytes(null)).toBe("");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5.0 MB");
  });

  it("takes the first lines of a brief", () => {
    expect(firstLines("a\n\n b \nc\nd", 2)).toEqual(["a", "b"]);
    expect(firstLines(null, 2)).toEqual([]);
  });
});

describe("closing label and tone", () => {
  it("counts days left", () => {
    expect(closingLabel(0, "active")).toBe("Closes today");
    expect(closingLabel(1, "active")).toBe("1 day left");
    expect(closingLabel(18, "active")).toBe("18 days left");
    expect(closingLabel(null, "active")).toBe("Date not stated");
  });

  it("treats expired tenders as closed", () => {
    expect(closingLabel(5, "expired")).toBe("Closed");
    expect(closingLabel(-2, "active")).toBe("Closed");
    expect(closingTone(5, "expired")).toBe("closed");
  });

  it("flags the last days", () => {
    expect(closingTone(2, "active")).toBe("urgent");
    expect(closingTone(7, "active")).toBe("soon");
    expect(closingTone(30, "active")).toBe("normal");
    expect(closingTone(null, "active")).toBe("normal");
  });
});
