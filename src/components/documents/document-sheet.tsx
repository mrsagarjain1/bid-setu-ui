"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { ChevronLeft, ChevronRight, ExternalLink, FileWarning, Quote } from "lucide-react";
import { describeError, documentFileUrl } from "@/lib/api-client";
import { DOCUMENT_KIND_LABEL, showKindBadge } from "@/lib/format";
import { useDocumentPage, useTenderDocuments } from "@/lib/hooks/use-tenders";
import { useElementWidth } from "@/lib/hooks/use-element-width";
import { findQuote, splitAtQuote } from "@/lib/quote";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { ButtonLink } from "@/components/shared/button-link";
import type { ViewerRequest } from "@/components/documents/document-viewer-provider";

const PdfPage = dynamic(() => import("@/components/documents/pdf-page"), {
  ssr: false,
  loading: () => <Skeleton className="h-[600px] w-full" />,
});

interface DocumentSheetProps {
  request: ViewerRequest | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DocumentSheet({ request, open, onOpenChange }: DocumentSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-3xl"
      >
        {request && <DocumentViewer key={`${request.docId}-${request.nonce}`} request={request} />}
      </SheetContent>
    </Sheet>
  );
}

type Tab = "pdf" | "text";

function DocumentViewer({ request }: { request: ViewerRequest }) {
  const documents = useTenderDocuments(request.tenderId);
  const doc = documents.data?.find((item) => item.id === request.docId);

  const [page, setPage] = useState(Math.max(1, request.page ?? 1));
  const [pdfPageCount, setPdfPageCount] = useState<number | null>(null);
  const [chosenTab, setChosenTab] = useState<Tab | null>(null);
  const [containerRef, width] = useElementWidth<HTMLDivElement>();

  const total = pdfPageCount ?? doc?.page_count ?? null;
  const canShowPdf = doc?.file_available === true;
  const tab: Tab = chosenTab ?? (canShowPdf ? "pdf" : "text");

  const goTo = (next: number) => setPage(Math.min(Math.max(1, next), total ?? Math.max(1, next)));

  const pageText = useDocumentPage(request.tenderId, request.docId, page, tab === "text" && Boolean(doc));
  const quoteIsHere = Boolean(request.quote) && page === request.page;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <SheetHeader className="gap-1 border-b border-border p-4 pr-14">
        <SheetTitle className="flex flex-wrap items-center gap-2 text-base">
          <span className="truncate">{doc?.label ?? (documents.isLoading ? "Loading document..." : "Document")}</span>
          {doc && showKindBadge(doc.label, doc.kind) && <Badge variant="secondary">{DOCUMENT_KIND_LABEL[doc.kind]}</Badge>}
          {doc?.ocr_page_count ? <Badge variant="outline">{doc.ocr_page_count} scanned pages read by OCR</Badge> : null}
        </SheetTitle>
        <SheetDescription className="line-clamp-2">{request.title ?? "Tender document"}</SheetDescription>
      </SheetHeader>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2">
        <div className="flex items-center gap-1 rounded-lg border border-input p-0.5" role="tablist" aria-label="View as">
          {(["pdf", "text"] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              disabled={value === "pdf" && !canShowPdf}
              onClick={() => setChosenTab(value)}
              className={cn(
                "rounded-md px-3 py-1 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40",
                tab === value ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {value === "pdf" ? "PDF" : "Text"}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon-sm" onClick={() => goTo(page - 1)} disabled={page <= 1} aria-label="Previous page">
            <ChevronLeft className="size-4" />
          </Button>
          <span className="text-sm text-muted-foreground">
            Page <span className="font-medium text-foreground">{page}</span>
            {total ? ` of ${total}` : ""}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => goTo(page + 1)}
            disabled={total !== null && page >= total}
            aria-label="Next page"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      {request.quote && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-3">
          <div className="flex items-start gap-2">
            <Quote className="mt-0.5 size-4 shrink-0 text-amber-700" />
            <div className="min-w-0 flex-1 text-sm">
              <p className="text-xs font-medium text-amber-800">
                Quoted on page {request.page ?? "?"}
                {!quoteIsHere && request.page ? (
                  <>
                    {" · "}
                    <button type="button" className="underline underline-offset-2" onClick={() => goTo(request.page ?? 1)}>
                      Go to that page
                    </button>
                  </>
                ) : null}
              </p>
              <p className="mt-1 text-amber-950">&ldquo;{request.quote}&rdquo;</p>
            </div>
          </div>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-auto p-4">
        <div ref={containerRef} className="mx-auto w-full max-w-3xl">
          {documents.isError ? (
            <p className="py-10 text-center text-sm text-destructive">{describeError(documents.error)}</p>
          ) : documents.isLoading ? (
            <Skeleton className="h-[600px] w-full" />
          ) : !doc ? (
            <p className="py-10 text-center text-sm text-muted-foreground">This document is not in the list for the tender.</p>
          ) : tab === "pdf" && canShowPdf ? (
            <PdfPage
              key={doc.id}
              url={documentFileUrl(request.tenderId, doc.id)}
              page={page}
              width={Math.min(width, 760)}
              onPageCount={setPdfPageCount}
            />
          ) : tab === "pdf" ? (
            <NoPdf />
          ) : (
            <PageText
              loading={pageText.isLoading}
              error={pageText.isError ? describeError(pageText.error) : null}
              text={pageText.data?.text ?? ""}
              unread={pageText.data?.unread ?? false}
              fromOcr={pageText.data?.from_ocr ?? false}
              quote={quoteIsHere ? (request.quote ?? null) : null}
            />
          )}
        </div>
      </div>

      {doc && (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border px-4 py-3">
          {canShowPdf && (
            <ButtonLink href={documentFileUrl(request.tenderId, doc.id)} external variant="outline" size="sm">
              <ExternalLink className="mr-1.5 size-3.5" />
              Open PDF in a new tab
            </ButtonLink>
          )}
          <ButtonLink href={doc.url} external variant="outline" size="sm">
            <ExternalLink className="mr-1.5 size-3.5" />
            Open on the portal
          </ButtonLink>
        </div>
      )}
    </div>
  );
}

function NoPdf() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
      <FileWarning className="mb-3 size-10" />
      <p className="text-sm font-medium">The PDF is not stored on the server</p>
      <p className="mt-1 max-w-sm text-xs">
        Drawings are listed but not downloaded, and a failed download leaves no file. Use the portal link below.
      </p>
    </div>
  );
}

interface PageTextProps {
  loading: boolean;
  error: string | null;
  text: string;
  unread: boolean;
  fromOcr: boolean;
  quote: string | null;
}

function PageText({ loading, error, text, unread, fromOcr, quote }: PageTextProps) {
  if (loading) return <Skeleton className="h-[400px] w-full" />;
  if (error) return <p className="py-10 text-center text-sm text-destructive">{error}</p>;
  if (unread) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        This page was not read (a scanned page beyond the OCR limit, or OCR is off), so there is no text.
      </p>
    );
  }
  if (!text.trim()) {
    return <p className="py-10 text-center text-sm text-muted-foreground">This page has no text.</p>;
  }

  const match = quote ? findQuote(text, quote) : null;
  const [before, quoted, after] = splitAtQuote(text, match);

  return (
    <div className="space-y-3">
      {fromOcr && (
        <p className="rounded-md border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
          This page was read by OCR. Check exact figures in the PDF.
        </p>
      )}
      {quote && !match && (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          The quote is not word for word on this page (the text differs slightly), so it is not marked.
        </p>
      )}
      <pre className="font-sans text-sm leading-7 break-words whitespace-pre-wrap text-foreground">
        {before}
        {quoted && <mark className="rounded bg-amber-200 px-0.5 text-amber-950">{quoted}</mark>}
        {after}
      </pre>
    </div>
  );
}
