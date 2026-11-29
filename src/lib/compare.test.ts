import { describe, expect, it } from "vitest";
import type { Brief, TenderDetail } from "@/lib/api-types";
import { NOT_STATED, buildComparison, type CompareSide } from "./compare";

const source = { quote: "q", verified: true, verification: "ok", from_ocr: false };

function tender(overrides: Partial<TenderDetail> = {}): TenderDetail {
  return {
    id: "tnd_1",
    title: "Tunnel",
    estimated_value_display: "Refer Docs",
    emd_display: "Refer Docs",
    document_fee_display: "Refer Docs",
    closing_at: "2026-12-16T09:30:00Z",
    pre_bid_meeting_at: null,
    technical_opening_at: null,
    has_corrigendum: false,
    document_count: 4,
    ...overrides,
  } as TenderDetail;
}

function brief(overrides: Partial<Brief> = {}): Brief {
  return {
    tender_id: "tnd_1",
    status: "ready",
    size: "full",
    facts_total: 10,
    facts_verified: 10,
    facts: {
      estimated_cost: { value_inr: 35_675_100_000, source },
      bid_security: { value_inr: 356_751_000, source },
      completion_months: { value: 60, source },
      eligibility: [
        { kind: "technical_capacity", title: "Assessment period", text: "t", source },
        { kind: "technical_capacity", title: "Threshold Technical Capacity", text: "t", amount_inr: 10_000_000_000, source },
        { kind: "something_new", title: "A rule of a kind the UI does not know", text: "t", source },
      ],
    },
    timeline: {
      bid_due_extensions: 3,
      bid_due_extended_days: 46,
      events: [{ event: "bid_due", label: "Bid due", current_at: "2026-12-10T05:30:00Z", has_time: true, derived: false, changed: true }],
    },
    corrigenda: [
      { doc_id: "d1", doc_label: "C1", unreadable: false },
      { doc_id: "d2", doc_label: "C2", unreadable: false },
    ],
    ...overrides,
  } as Brief;
}

const withBrief: CompareSide = { tender: tender(), brief: brief() };
const portalOnly: CompareSide = { tender: tender({ estimated_value_display: "₹ 120.00 Cr." }), brief: null };

const find = (rows: ReturnType<typeof buildComparison>, label: string) => rows.find((r) => r.label === label)!;

describe("buildComparison", () => {
  const rows = buildComparison(withBrief, portalOnly);

  it("uses the brief when there is one and the portal figure when there is not", () => {
    const cost = find(rows, "Estimated cost");
    expect(cost.left.lines).toEqual(["₹ 3,567.51 Cr"]);
    expect(cost.right.lines).toEqual(["₹ 120.00 Cr."]);
    expect(cost.differs).toBe(true);
  });

  it("says not stated when neither the brief nor the portal has a figure", () => {
    const security = find(rows, "Bid security");
    expect(security.left.lines).toEqual(["₹ 35.68 Cr"]);
    expect(security.right.lines).toEqual([NOT_STATED]);
    expect(security.differs).toBe(false);
  });

  it("keeps how often the bid due date moved as a note under the date", () => {
    const due = find(rows, "Bid due");
    expect(due.left).toEqual({ lines: ["10 Dec 2026, 11:00 am IST"], note: "Moved 3 times, 46 days later in all" });
    expect(due.right).toEqual({ lines: ["16 Dec 2026, 3:00 pm IST"] });
  });

  it("counts corrigenda from the brief, or from the portal flag", () => {
    const sides = find(rows, "Corrigenda");
    expect(sides.left.lines).toEqual(["2 corrigenda"]);
    expect(sides.right.lines).toEqual(["None listed"]);
  });

  it("lists eligibility by kind, with the rules that carry an amount first", () => {
    const capacity = find(rows, "Technical capacity");
    expect(capacity.left.lines).toEqual(["Threshold Technical Capacity: ₹ 1,000 Cr", "Assessment period"]);
    expect(capacity.right.lines).toEqual([NOT_STATED]);
    expect(rows.some((r) => r.label === "Joint venture")).toBe(false);
  });

  it("puts kinds it does not know under Other", () => {
    expect(find(rows, "Other").left.lines).toEqual(["A rule of a kind the UI does not know"]);
  });

  it("marks whether the brief was made", () => {
    const docs = find(rows, "Documents");
    expect(docs.left.lines).toEqual(["4 documents, brief made"]);
    expect(docs.right.lines).toEqual(["4 documents, no brief yet"]);
  });

  it("does not mark equal values as different", () => {
    const same = buildComparison(withBrief, { tender: tender({ id: "tnd_2" }), brief: brief() });
    expect(same.every((r) => !r.differs)).toBe(true);
  });

  it("treats a brief that is not ready like no brief", () => {
    const side = { tender: tender(), brief: brief({ status: "not_ready", facts: undefined }) };
    expect(find(buildComparison(side, side), "Estimated cost").left.lines).toEqual([NOT_STATED]);
  });
});
