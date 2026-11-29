import type { DocumentKind, TenderStatus } from "@/lib/api-types";

const IST = "Asia/Kolkata";

// Month names are written out here because the browser's own short names differ ("Sept" in en-IN),
// and the API and the brief text use "Sep".
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const istParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: IST,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  hourCycle: "h23",
});

function inIst(date: Date) {
  const parts = istParts.formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
  return { year: read("year"), month: read("month"), day: read("day"), hour: read("hour") % 24, minute: read("minute") };
}

/** "16 Dec 2026, 3:00 pm IST", or "16 Dec 2026" when the document gives no time. */
export function formatIst(iso: string | null | undefined, withTime = true): string {
  if (!iso) return "Not stated";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Not stated";
  const { year, month, day, hour, minute } = inIst(date);
  const dayText = `${day} ${MONTHS[month - 1]} ${year}`;
  if (!withTime) return dayText;
  const clock = `${hour % 12 === 0 ? 12 : hour % 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "pm" : "am"}`;
  return `${dayText}, ${clock} IST`;
}

/** A calendar date such as an issue date ("2026-11-09") shown as "9 Nov 2026". */
export function formatDay(day: string | null | undefined): string {
  if (!day) return "Not stated";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return day;
  return `${Number(match[3])} ${MONTHS[Number(match[2]) - 1]} ${match[1]}`;
}

/** "1 page", "2 pages". */
export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

const grouped = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** "₹ 35,67,51,000" */
export function formatInrFull(amount: number): string {
  return `₹ ${grouped.format(amount)}`;
}

function trimmed(value: number): string {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(value);
}

/** "₹ 35.68 Cr", "₹ 4.25 lakh" or the full amount below a lakh. */
export function formatInrShort(amount: number): string {
  const size = Math.abs(amount);
  if (size >= 1e7) return `₹ ${trimmed(amount / 1e7)} Cr`;
  if (size >= 1e5) return `₹ ${trimmed(amount / 1e5)} lakh`;
  return formatInrFull(amount);
}

export function formatMonths(value: number): string {
  const text = trimmed(value);
  return `${text} ${value === 1 ? "month" : "months"}`;
}

export function formatDays(value: number): string {
  const text = trimmed(value);
  return `${text} ${value === 1 ? "day" : "days"}`;
}

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export type ClosingTone = "urgent" | "soon" | "normal" | "closed";

export function closingTone(days: number | null, status: TenderStatus): ClosingTone {
  if (status === "expired" || (days !== null && days < 0)) return "closed";
  if (days === null) return "normal";
  if (days <= 3) return "urgent";
  if (days <= 7) return "soon";
  return "normal";
}

export function closingLabel(days: number | null, status: TenderStatus): string {
  if (status === "expired" || (days !== null && days < 0)) return "Closed";
  if (days === null) return "Date not stated";
  if (days === 0) return "Closes today";
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

export const DOCUMENT_KIND_LABEL: Record<DocumentKind, string> = {
  nit: "NIT",
  rfp: "RFP",
  dca: "DCA",
  schedules: "Schedules",
  drawings: "Drawings",
  corrigendum: "Corrigendum",
  boq: "BOQ",
  other: "Other",
};

/** False when the document's name already is its kind ("NIT"), so the badge would only repeat it. */
export function showKindBadge(label: string, kind: DocumentKind): boolean {
  return label.trim().toLowerCase() !== DOCUMENT_KIND_LABEL[kind].toLowerCase();
}

/** First `count` lines of a multi-line text (the five-line brief on a card). */
export function firstLines(text: string | null | undefined, count: number): string[] {
  if (!text) return [];
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, count);
}
