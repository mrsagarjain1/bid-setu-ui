import type { AmountFact, Brief, DateEvent, TenderDetail } from "@/lib/api-types";
import { formatDays, formatInrShort, formatIst, formatMonths, plural } from "@/lib/format";
import { kindLabel } from "@/lib/facts";

export const NOT_STATED = "Not stated";

export interface CompareSide {
  tender: TenderDetail;
  /** The stored brief, or null when none has been made (the portal's own figures are used then). */
  brief: Brief | null;
}

/** What one tender shows in a row: the values, and a small note under them. */
export interface CompareCell {
  lines: string[];
  note?: string;
}

export interface CompareRow {
  section: "Money" | "Time" | "Dates" | "Who can bid" | "Documents";
  label: string;
  left: CompareCell;
  right: CompareCell;
  /** True when both sides state something and it is not the same. */
  differs: boolean;
}

const ELIGIBILITY_ORDER = [
  "technical_capacity",
  "financial_capacity",
  "experience",
  "bid_capacity",
  "joint_venture",
  "local_content",
  "registration",
] as const;

type AmountField = "estimated_cost" | "bid_security" | "document_fee";

const stated = (text: string): CompareCell => ({ lines: [text] });
const notStated = (): CompareCell => stated(NOT_STATED);

function readyBrief(side: CompareSide): Brief | null {
  return side.brief && side.brief.status !== "not_ready" ? side.brief : null;
}

/** The portal writes "Refer Docs" when it has no figure. */
function portalText(text: string): string | null {
  const clean = text.trim();
  return clean && clean.toLowerCase() !== "refer docs" ? clean : null;
}

function amount(side: CompareSide, field: AmountField, portal: string): CompareCell {
  const fact: AmountFact | null | undefined = readyBrief(side)?.facts?.[field];
  if (fact) return stated(formatInrShort(fact.value_inr));
  return stated(portalText(portal) ?? NOT_STATED);
}

function months(side: CompareSide, field: "completion_months" | "maintenance_months"): CompareCell {
  const fact = readyBrief(side)?.facts?.[field];
  return stated(fact ? formatMonths(fact.value) : NOT_STATED);
}

function validity(side: CompareSide): CompareCell {
  const fact = readyBrief(side)?.facts?.bid_validity_days;
  return stated(fact ? formatDays(fact.value) : NOT_STATED);
}

function eventDate(side: CompareSide, event: DateEvent, portalIso: string | null | undefined): CompareCell {
  const found = readyBrief(side)?.timeline?.events?.find((item) => item.event === event);
  if (found?.current_at) return stated(formatIst(found.current_at, found.has_time));
  return stated(portalIso ? formatIst(portalIso) : NOT_STATED);
}

function bidDue(side: CompareSide): CompareCell {
  const cell = eventDate(side, "bid_due", side.tender.closing_at);
  const timeline = readyBrief(side)?.timeline;
  if (timeline && timeline.bid_due_extensions > 0) {
    const days = timeline.bid_due_extended_days ? `, ${timeline.bid_due_extended_days} days later in all` : "";
    cell.note = `Moved ${plural(timeline.bid_due_extensions, "time")}${days}`;
  }
  return cell;
}

function corrigenda(side: CompareSide): CompareCell {
  const brief = readyBrief(side);
  if (brief?.corrigenda) {
    return stated(brief.corrigenda.length === 0 ? "None" : plural(brief.corrigenda.length, "corrigendum", "corrigenda"));
  }
  return stated(side.tender.has_corrigendum ? "Yes (read the documents for details)" : "None listed");
}

/** Rules of one kind, the ones that carry an amount first, because the amount is what is compared. */
function eligibility(side: CompareSide, kind: string): CompareCell {
  const items = readyBrief(side)?.facts?.eligibility ?? [];
  const wanted = items.filter((item) => (kind === "other" ? !ELIGIBILITY_ORDER.includes(item.kind as never) : item.kind === kind));
  const ordered = [...wanted.filter((item) => item.amount_inr), ...wanted.filter((item) => !item.amount_inr)];
  if (ordered.length === 0) return notStated();
  return { lines: ordered.map((item) => (item.amount_inr ? `${item.title}: ${formatInrShort(item.amount_inr)}` : item.title)) };
}

function documents(side: CompareSide): CompareCell {
  const listed = plural(side.tender.document_count, "document");
  return stated(readyBrief(side) ? `${listed}, brief made` : `${listed}, no brief yet`);
}

const isStated = (cell: CompareCell) => cell.lines.length > 0 && cell.lines[0] !== NOT_STATED;
const sameCell = (a: CompareCell, b: CompareCell) => a.lines.join("\n") === b.lines.join("\n") && (a.note ?? "") === (b.note ?? "");

function row(section: CompareRow["section"], label: string, left: CompareCell, right: CompareCell): CompareRow {
  return { section, label, left, right, differs: isStated(left) && isStated(right) && !sameCell(left, right) };
}

/** Two tenders side by side. Every figure comes from the stored brief, or from the portal page when there is none. */
export function buildComparison(left: CompareSide, right: CompareSide): CompareRow[] {
  const rows: CompareRow[] = [
    row("Money", "Estimated cost", amount(left, "estimated_cost", left.tender.estimated_value_display), amount(right, "estimated_cost", right.tender.estimated_value_display)),
    row("Money", "Bid security", amount(left, "bid_security", left.tender.emd_display), amount(right, "bid_security", right.tender.emd_display)),
    row("Money", "RFP fee", amount(left, "document_fee", left.tender.document_fee_display), amount(right, "document_fee", right.tender.document_fee_display)),
    row("Time", "Completion period", months(left, "completion_months"), months(right, "completion_months")),
    row("Time", "Maintenance period", months(left, "maintenance_months"), months(right, "maintenance_months")),
    row("Time", "Bid validity", validity(left), validity(right)),
    row("Dates", "Bid due", bidDue(left), bidDue(right)),
    row("Dates", "Pre-bid meeting", eventDate(left, "prebid_meeting", left.tender.pre_bid_meeting_at), eventDate(right, "prebid_meeting", right.tender.pre_bid_meeting_at)),
    row("Dates", "Technical bids opened", eventDate(left, "technical_opening", left.tender.technical_opening_at), eventDate(right, "technical_opening", right.tender.technical_opening_at)),
    row("Dates", "Corrigenda", corrigenda(left), corrigenda(right)),
  ];

  for (const kind of [...ELIGIBILITY_ORDER, "other"]) {
    const a = eligibility(left, kind);
    const b = eligibility(right, kind);
    if (!isStated(a) && !isStated(b)) continue;
    rows.push(row("Who can bid", kindLabel(kind), a, b));
  }

  rows.push(row("Documents", "Documents", documents(left), documents(right)));
  return rows;
}
