"use client";

import { AlertTriangle, ChevronDown, Info } from "lucide-react";
import type { AskAnswer, Citation } from "@/lib/api-types";
import { DOCUMENT_KIND_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { useDocumentViewer } from "@/components/documents/document-viewer-provider";

const VERIFICATION_NOTE: Record<string, string> = {
  ok_page_corrected: "The quote was on a neighbouring page, so the page was corrected.",
  ok_fuzzy: "Matched with a small difference (usually OCR).",
};

function CitationChip({ citation }: { citation: Citation }) {
  const viewer = useDocumentViewer();
  return (
    <button
      type="button"
      onClick={() =>
        viewer.open({
          tenderId: citation.tender_id,
          docId: citation.doc_id,
          page: citation.page,
          quote: citation.quote,
          title: citation.tender_label,
        })
      }
      title={`${citation.doc_label}, page ${citation.page}: “${citation.quote}”`}
      className="mx-0.5 inline-flex size-5 items-center justify-center rounded-full bg-primary/10 align-baseline text-[11px] font-semibold text-primary transition-colors hover:bg-primary/20 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      {citation.n}
    </button>
  );
}

interface AnswerViewProps {
  answer: AskAnswer;
  seconds?: number;
}

/** An answer with its claims, the quote behind each one, and what the model was shown. */
export function AnswerView({ answer, seconds }: AnswerViewProps) {
  const viewer = useDocumentViewer();
  const claims = answer.claims ?? [];
  const citations = answer.citations ?? [];
  const passages = answer.passages ?? [];
  const byNumber = new Map(citations.map((citation) => [citation.n, citation]));
  const manyTenders = new Set(citations.map((citation) => citation.tender_id)).size > 1;
  const used = passages.filter((passage) => passage.cited).length;
  const usage = answer.usage ?? {};

  return (
    <div className="space-y-4">
      {!answer.found ? (
        <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm">
          <p className="font-medium">No answer in the documents</p>
          <p className="mt-1 text-muted-foreground">{answer.answer_markdown}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            Try naming the tender or using the words the document uses. A question across all tenders only covers tenders whose
            documents were read.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {claims.map((claim, index) => (
            <li key={index} className="flex gap-2.5">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary/60" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-sm leading-relaxed">
                  {claim.text}
                  {(claim.citations ?? []).map((n) => {
                    const citation = byNumber.get(n);
                    return citation ? <CitationChip key={n} citation={citation} /> : null;
                  })}
                </p>
                {claim.needs_check && (
                  <p className="mt-1.5 inline-flex items-start gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-xs text-amber-900">
                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                    <span>
                      Check this figure or date against the quote.
                      {(claim.check_notes ?? []).length > 0 && <> {(claim.check_notes ?? []).join(" ")}</>}
                    </span>
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {answer.found && answer.not_found_note && (
        <p className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-950">
          <Info className="mt-0.5 size-4 shrink-0 text-sky-600" aria-hidden="true" />
          <span>
            <span className="font-medium">Not found in the documents:</span> {answer.not_found_note}
          </span>
        </p>
      )}

      {citations.length > 0 && (
        <section aria-label="Sources" className="space-y-2">
          <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Sources</h3>
          <ol className="space-y-2">
            {citations.map((citation) => (
              <li key={citation.n} className="rounded-lg border border-border p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                    {citation.n}
                  </span>
                  <Badge variant="secondary">{DOCUMENT_KIND_LABEL[citation.doc_kind]}</Badge>
                  <span className="text-sm font-medium">
                    {citation.doc_label}, page {citation.page}
                  </span>
                  {citation.from_ocr && <Badge variant="outline">read by OCR</Badge>}
                  <button
                    type="button"
                    className="ml-auto text-xs font-medium text-primary underline-offset-4 hover:underline"
                    onClick={() =>
                      viewer.open({
                        tenderId: citation.tender_id,
                        docId: citation.doc_id,
                        page: citation.page,
                        quote: citation.quote,
                        title: citation.tender_label,
                      })
                    }
                  >
                    Open the page
                  </button>
                </div>
                {manyTenders && <p className="mt-1 truncate text-xs text-muted-foreground">{citation.tender_label}</p>}
                <blockquote className="mt-2 border-l-2 border-primary/30 pl-3 text-xs leading-relaxed text-muted-foreground italic">
                  &ldquo;{citation.quote}&rdquo;
                </blockquote>
                {VERIFICATION_NOTE[citation.verification] && (
                  <p className="mt-1.5 text-[11px] text-muted-foreground">{VERIFICATION_NOTE[citation.verification]}</p>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      {passages.length > 0 && (
        <details className="group rounded-lg border border-border text-sm">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground">
            <span>
              What the AI read: {passages.length} passages, {used} used
            </span>
            <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <ul className="space-y-2 border-t border-border p-3">
            {passages.map((passage) => (
              <li key={passage.chunk_id} className={cn("rounded-md bg-muted/40 p-2 text-xs", passage.cited && "ring-1 ring-primary/30")}>
                <p className="font-medium">
                  {passage.doc_label}, page {passage.page_start}
                  {passage.page_end !== passage.page_start ? ` to ${passage.page_end}` : ""}
                  {passage.cited && <span className="ml-2 text-primary">used</span>}
                </p>
                {passage.heading && <p className="text-muted-foreground">{passage.heading}</p>}
                <p className="mt-1 line-clamp-3 text-muted-foreground">{passage.text}</p>
              </li>
            ))}
          </ul>
        </details>
      )}

      <p className="text-[11px] text-muted-foreground">
        {[
          seconds !== undefined ? `${seconds.toFixed(1)} s` : null,
          answer.model || null,
          usage.prompt_tokens ? `${usage.prompt_tokens.toLocaleString("en-IN")} tokens read` : null,
          answer.dropped_claims ? `${answer.dropped_claims} unsupported ${answer.dropped_claims === 1 ? "claim was" : "claims were"} left out` : null,
          answer.vector_search_used === false ? "keyword search only" : null,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
    </div>
  );
}
