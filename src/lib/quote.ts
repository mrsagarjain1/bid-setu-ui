export interface QuoteMatch {
  start: number;
  end: number;
  /** True when only the opening words of the quote were found (the page text differs a little, e.g. OCR). */
  partial: boolean;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function search(text: string, words: string[]): { start: number; end: number } | null {
  if (words.length === 0) return null;
  const pattern = new RegExp(words.map(escapeRegExp).join("\\s+"), "i");
  const found = pattern.exec(text);
  return found ? { start: found.index, end: found.index + found[0].length } : null;
}

const PREFIX_WORDS = 8;

/**
 * Where a quote sits in the text of a page. Spaces and line breaks may differ between the quote and
 * the page, so words are matched with any amount of white space between them.
 */
export function findQuote(text: string, quote: string): QuoteMatch | null {
  const words = quote.trim().split(/\s+/).filter(Boolean);
  const whole = search(text, words);
  if (whole) return { ...whole, partial: false };
  if (words.length > PREFIX_WORDS) {
    const opening = search(text, words.slice(0, PREFIX_WORDS));
    if (opening) return { ...opening, partial: true };
  }
  return null;
}

/** The text split around a match: [before, quoted, after]. */
export function splitAtQuote(text: string, match: QuoteMatch | null): [string, string, string] {
  if (!match) return [text, "", ""];
  return [text.slice(0, match.start), text.slice(match.start, match.end), text.slice(match.end)];
}
