import { describe, expect, it } from "vitest";
import type { FactSource, TenderFacts } from "@/lib/api-types";
import { buildFactRows, filterFactRows, kindLabel } from "./facts";

const source = (page: number): FactSource => ({
  doc_id: "doc_1",
  doc_label: "RFP",
  page,
  quote: "q",
  verified: true,
  verification: "ok",
  from_ocr: false,
});

const facts: TenderFacts = {
  estimated_cost: { value_inr: 35_675_100_000, source: source(50) },
  bid_security: { value_inr: 356_751_000, source: source(50) },
  completion_months: { value: 60, source: source(9) },
  key_dates: [
    { event: "bid_due", label: "BID Due Date", at: "2026-12-10T05:30:00Z", has_time: true, derived: false, source: source(1) },
    { event: "financial_opening", label: "Opening of Financial BID", has_time: false, derived: true, note: "Date is hosted on the portal.", source: null },
  ],
  eligibility: [
    { kind: "technical_capacity", title: "Threshold Technical Capacity", text: "Rs. 1,000 crore", amount_inr: 10_000_000_000, source: source(49) },
    { kind: "joint_venture", title: "Lead member share", text: "At least 51%", source: source(30) },
  ],
  terms: [{ kind: "performance_security", text: "3% of the bid price", source: source(50) }],
  forms: [{ name: "Form A: Letter comprising the Bid", source: source(60) }],
  notable: [{ text: "Hard copies must be received", why: "Missing copies can stop the opening", source: source(38) }],
};

describe("buildFactRows", () => {
  const rows = buildFactRows(facts);

  it("lists the groups in reading order", () => {
    const groups = rows.map((row) => row.group);
    expect(groups.indexOf("Key numbers")).toBeLessThan(groups.indexOf("Dates as first published"));
    expect(groups.indexOf("Dates as first published")).toBeLessThan(groups.indexOf("Who can bid"));
    expect(groups.at(-1)).toBe("Worth noticing");
  });

  it("writes amounts in crore with the full figure", () => {
    const cost = rows.find((row) => row.label === "Estimated cost");
    expect(cost?.text).toBe("₹ 3,567.51 Cr (₹ 35,67,51,00,000)");
    expect(rows.find((row) => row.label === "Bid security")?.text).toBe("₹ 35.68 Cr (₹ 35,67,51,000)");
  });

  it("writes dates in Indian time and keeps date rules", () => {
    expect(rows.find((row) => row.label === "BID Due Date")?.text).toBe("10 Dec 2026, 11:00 am IST");
    const opening = rows.find((row) => row.label === "Opening of Financial BID");
    expect(opening?.text).toBe("No fixed date");
    expect(opening?.note).toBe("Date is hosted on the portal.");
    expect(opening?.source).toBeNull();
  });

  it("keeps the amount and kind of eligibility rules", () => {
    const capacity = rows.find((row) => row.label === "Threshold Technical Capacity");
    expect(capacity?.kind).toBe("technical_capacity");
    expect(capacity?.note).toContain("₹ 1,000 Cr");
  });

  it("gives every row a unique id", () => {
    expect(new Set(rows.map((row) => row.id)).size).toBe(rows.length);
  });

  it("copes with a brief that has few facts", () => {
    expect(buildFactRows({})).toEqual([]);
  });
});

describe("filterFactRows", () => {
  const rows = buildFactRows(facts);

  it("keeps rows that contain every word, in the label, the text or the note", () => {
    // "Performance security: 3% of the bid price" holds both words as well.
    expect(filterFactRows(rows, "bid security").map((row) => row.label)).toEqual(["Bid security", "Performance security"]);
    expect(filterFactRows(rows, "JOINT lead").map((row) => row.label)).toEqual(["Lead member share"]);
    expect(filterFactRows(rows, "missing copies").map((row) => row.label)).toEqual(["Note"]);
  });

  it("returns nothing when a word is not there", () => {
    expect(filterFactRows(rows, "arbitration")).toEqual([]);
  });

  it("returns everything for an empty query", () => {
    expect(filterFactRows(rows, "  ")).toHaveLength(rows.length);
  });
});

describe("kindLabel", () => {
  it("makes a readable name", () => {
    expect(kindLabel("technical_capacity")).toBe("Technical capacity");
    expect(kindLabel("")).toBe("Other");
  });
});
