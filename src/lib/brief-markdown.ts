/** The source note the API puts after a fact: _(RFP, p.50)_ */
export const SOURCE_NOTE = /^\((.+?),\s*p\.(\d+)\)$/;

export interface SourceNote {
  label: string;
  page: number;
}

/** Reads "(RFP, p.50)" into its document label and page, or null when the text is something else. */
export function parseSourceNote(text: string): SourceNote | null {
  const found = SOURCE_NOTE.exec(text.trim());
  if (!found) return null;
  const page = Number(found[2]);
  return Number.isInteger(page) && page >= 1 ? { label: found[1].trim(), page } : null;
}

/**
 * The markdown without one "## heading" section. The brief page shows the watch-outs as cards with
 * links to their sources, so the plain-text section would say everything twice.
 */
export function removeSection(markdown: string, heading: string): string {
  const lines = markdown.split("\n");
  const kept: string[] = [];
  let skipping = false;
  for (const line of lines) {
    const isH2 = /^##\s+/.test(line) && !/^###/.test(line);
    if (isH2) skipping = line.replace(/^##\s+/, "").trim().toLowerCase() === heading.trim().toLowerCase();
    if (!skipping) kept.push(line);
  }
  return kept.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
}

/**
 * The text under one "## heading", without the heading line itself, or null when the brief has no
 * such section (or it is empty). The full brief shows the corrigenda in a card of their own, so it
 * needs them apart from the rest.
 */
export function extractSection(markdown: string, heading: string): string | null {
  const wanted = heading.trim().toLowerCase();
  const found: string[] = [];
  let inside = false;
  let seen = false;
  for (const line of markdown.split("\n")) {
    const isH2 = /^##\s+/.test(line) && !/^###/.test(line);
    if (isH2) {
      inside = line.replace(/^##\s+/, "").trim().toLowerCase() === wanted;
      seen = seen || inside;
      continue;
    }
    if (inside) found.push(line);
  }
  if (!seen) return null;
  const text = found.join("\n").trim();
  return text.length > 0 ? `${text}\n` : null;
}

/** Text of a react-markdown child list, to read the words inside an <em>. */
export function nodeText(node: unknown): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join("");
  return "";
}
