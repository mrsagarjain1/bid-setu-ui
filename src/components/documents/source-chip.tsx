"use client";

import { FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDocumentViewer } from "@/components/documents/document-viewer-provider";

interface SourceChipProps {
  tenderId: string;
  /** Shown under the document title in the viewer. */
  tenderTitle?: string;
  docId: string | null | undefined;
  docLabel: string;
  page: number | null | undefined;
  /** The exact words behind the fact; the viewer points them out. */
  quote?: string | null;
  className?: string;
}

/** "RFP, p.50": click to read that page of the document, with the quoted words marked. */
export function SourceChip({ tenderId, tenderTitle, docId, docLabel, page, quote, className }: SourceChipProps) {
  const viewer = useDocumentViewer();
  const text = page ? `${docLabel}, p.${page}` : docLabel;
  const base =
    "inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 align-baseline text-[11px] font-medium whitespace-nowrap";

  if (!docId) {
    return <span className={cn(base, "border-border bg-muted text-muted-foreground", className)}>{text}</span>;
  }

  return (
    <button
      type="button"
      onClick={() => viewer.open({ tenderId, docId, page: page ?? 1, quote, title: tenderTitle })}
      title={quote ? `Open the page. Quote: “${quote}”` : "Open the document at this page"}
      className={cn(
        base,
        "cursor-pointer border-primary/25 bg-primary/5 text-primary transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        className,
      )}
    >
      <FileText className="size-3 shrink-0" aria-hidden="true" />
      <span className="truncate">{text}</span>
    </button>
  );
}
