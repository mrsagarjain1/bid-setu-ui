import type { FactSource, TenderFacts } from "@/lib/api-types";
import { formatDays, formatInrFull, formatInrShort, formatIst, formatMonths } from "@/lib/format";

export type FactGroup =
  | "Key numbers"
  | "Dates as first published"
  | "Who can bid"
  | "Key terms"
  | "Forms to submit"
  | "Worth noticing";

/** A line under a group heading, where the group needs one. */
export const GROUP_NOTE: Partial<Record<FactGroup, string>> = {
  "Dates as first published":
    "As printed in the notice and the RFP, before any corrigendum. The Dates tab shows the current dates.",
};

export interface FactRow {
  id: string;
  group: FactGroup;
  /** A short name for the fact ("Bid security", "Net worth"). */
  label: string;
  /** The value or the sentence. */
  text: string;
  /** Extra line: why it matters, or the rule a date follows. */
  note?: string;
  /** The kind inside a group (eligibility: technical capacity, joint venture ...). */
  kind?: string;
  source: FactSource | null;
}

export const FACT_GROUPS: readonly FactGroup[] = [
  "Key numbers",
  "Dates as first published",
  "Who can bid",
  "Key terms",
  "Forms to submit",
  "Worth noticing",
];

/** "technical_capacity" becomes "Technical capacity". */
export function kindLabel(kind: string): string {
  const words = kind.replace(/_/g, " ").trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : "Other";
}

function amountText(amount: number): string {
  const short = formatInrShort(amount);
  const full = formatInrFull(amount);
  return short === full ? full : `${short} (${full})`;
}

/** Every checked fact of a brief as one flat list, in the order a reader wants them. */
export function buildFactRows(facts: TenderFacts): FactRow[] {
  const rows: FactRow[] = [];
  const add = (row: Omit<FactRow, "id">) => rows.push({ ...row, id: `${row.group}-${rows.length}` });

  if (facts.work) add({ group: "Key numbers", label: "Work", text: facts.work.value, source: facts.work.source });
  if (facts.mode) add({ group: "Key numbers", label: "Mode", text: facts.mode.value, source: facts.mode.source });
  if (facts.estimated_cost) {
    add({ group: "Key numbers", label: "Estimated cost", text: amountText(facts.estimated_cost.value_inr), source: facts.estimated_cost.source });
  }
  if (facts.bid_security) {
    add({ group: "Key numbers", label: "Bid security", text: amountText(facts.bid_security.value_inr), source: facts.bid_security.source });
  }
  if (facts.document_fee) {
    add({ group: "Key numbers", label: "RFP fee", text: amountText(facts.document_fee.value_inr), source: facts.document_fee.source });
  }
  if (facts.completion_months) {
    add({ group: "Key numbers", label: "Completion period", text: formatMonths(facts.completion_months.value), source: facts.completion_months.source });
  }
  if (facts.maintenance_months) {
    add({ group: "Key numbers", label: "Maintenance period", text: formatMonths(facts.maintenance_months.value), source: facts.maintenance_months.source });
  }
  if (facts.bid_validity_days) {
    add({ group: "Key numbers", label: "Bid validity", text: formatDays(facts.bid_validity_days.value), source: facts.bid_validity_days.source });
  }
  if (facts.submission) {
    add({ group: "Key numbers", label: "How to submit", text: facts.submission.value, source: facts.submission.source });
  }

  for (const date of facts.key_dates ?? []) {
    add({
      group: "Dates as first published",
      label: date.label,
      text: date.at ? formatIst(date.at, date.has_time) : "No fixed date",
      note: date.note ?? (date.derived ? "Worked out from a rule in the documents." : undefined),
      source: date.source ?? null,
    });
  }

  for (const item of facts.eligibility ?? []) {
    add({
      group: "Who can bid",
      label: item.title,
      text: item.text,
      note: item.amount_inr ? `Amount: ${amountText(item.amount_inr)}` : undefined,
      kind: item.kind,
      source: item.source,
    });
  }

  for (const item of facts.terms ?? []) {
    add({ group: "Key terms", label: kindLabel(item.kind), text: item.text, kind: item.kind, source: item.source });
  }

  for (const item of facts.forms ?? []) {
    add({ group: "Forms to submit", label: item.name, text: item.name, source: item.source });
  }

  for (const item of facts.notable ?? []) {
    add({ group: "Worth noticing", label: "Note", text: item.text, note: item.why, source: item.source });
  }

  return rows;
}

/** Rows whose label, text or note contains every word typed (case does not matter). */
export function filterFactRows(rows: FactRow[], query: string): FactRow[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return rows;
  return rows.filter((row) => {
    const haystack = `${row.label} ${row.text} ${row.note ?? ""} ${row.kind ?? ""}`.toLowerCase();
    return words.every((word) => haystack.includes(word));
  });
}
