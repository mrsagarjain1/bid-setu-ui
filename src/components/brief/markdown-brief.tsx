"use client";

import { useMemo } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { nodeText, parseSourceNote } from "@/lib/brief-markdown";
import type { BriefDocument } from "@/lib/api-types";
import { cn } from "@/lib/utils";
import { SourceChip } from "@/components/documents/source-chip";

interface MarkdownBriefProps {
  markdown: string;
  tenderId: string;
  tenderTitle?: string;
  /** The documents the brief was made from. Used to turn "(RFP, p.50)" into a link. */
  documents: readonly BriefDocument[];
  className?: string;
}

/**
 * The brief as written by the API. Each source note (RFP, p.50) becomes a button that opens that
 * page, and the title line is left out because the page already shows it.
 */
export function MarkdownBrief({ markdown, tenderId, tenderTitle, documents, className }: MarkdownBriefProps) {
  const components = useMemo<Components>(() => {
    const byLabel = new Map(documents.map((doc) => [doc.label.trim().toLowerCase(), doc.doc_id]));
    return {
      h1: () => null,
      em: ({ children }) => {
        const note = parseSourceNote(nodeText(children));
        if (!note) return <em>{children}</em>;
        return (
          <SourceChip
            tenderId={tenderId}
            tenderTitle={tenderTitle}
            docId={byLabel.get(note.label.toLowerCase())}
            docLabel={note.label}
            page={note.page}
            className="mx-0.5"
          />
        );
      },
      a: ({ href, children }) => (
        <a href={href} target="_blank" rel="noopener noreferrer">
          {children}
        </a>
      ),
    };
  }, [documents, tenderId, tenderTitle]);

  return (
    <div
      className={cn(
        "markdown prose prose-sm max-w-none prose-headings:tracking-tight prose-h2:mt-8 prose-h2:mb-3 prose-h2:text-lg prose-li:my-1 prose-table:text-xs prose-th:font-semibold",
        className,
      )}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
