"use client";

import { Eye, ExternalLink, FileText } from "lucide-react";
import { describeError } from "@/lib/api-client";
import { DOCUMENT_KIND_LABEL, formatBytes, plural, showKindBadge } from "@/lib/format";
import { useTenderDocuments } from "@/lib/hooks/use-tenders";
import type { DocumentStatus, TenderDetail, TenderDocument } from "@/lib/api-types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ButtonLink } from "@/components/shared/button-link";
import { ErrorState } from "@/components/shared/error-state";
import { ReadAndBrief } from "@/components/brief/read-and-brief";
import { useDocumentViewer } from "@/components/documents/document-viewer-provider";

const STATUS: Record<DocumentStatus, { label: string; dot: string }> = {
  chunked: { label: "Read", dot: "bg-green-500" },
  extracted: { label: "Read, not searchable yet", dot: "bg-blue-500" },
  downloaded: { label: "Downloaded", dot: "bg-yellow-500" },
  pending: { label: "Not read yet", dot: "bg-gray-400" },
  failed: { label: "Failed", dot: "bg-red-500" },
  skipped: { label: "Not read (drawings)", dot: "bg-gray-400" },
};

function DocumentRow({ doc, tender }: { doc: TenderDocument; tender: TenderDetail }) {
  const viewer = useDocumentViewer();
  const status = STATUS[doc.status];
  const readable = doc.status === "chunked" || doc.status === "extracted";

  return (
    <Card size="sm">
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <p className="truncate font-medium" title={doc.label}>
              {doc.label}
            </p>
            {showKindBadge(doc.label, doc.kind) && <Badge variant="secondary">{DOCUMENT_KIND_LABEL[doc.kind]}</Badge>}
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className={cn("size-2 rounded-full", status.dot)} aria-hidden="true" />
              {status.label}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {[
              doc.page_count ? plural(doc.page_count, "page") : null,
              doc.ocr_page_count ? `${doc.ocr_page_count} read by OCR` : null,
              doc.unread_page_count ? `${plural(doc.unread_page_count, "page")} not read` : null,
              doc.chunk_count ? plural(doc.chunk_count, "passage") : null,
              formatBytes(doc.size_bytes) || null,
            ]
              .filter(Boolean)
              .join(" · ") || "Nothing stored yet"}
          </p>
          {doc.error && <p className="mt-1 text-xs text-destructive">{doc.error}</p>}
          {doc.unread_page_count > 0 && (
            <p className="mt-1 text-xs text-amber-700">
              Some pages were not read (scans beyond the OCR limit), so questions cannot use them.
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {readable && (
            <Button size="sm" onClick={() => viewer.open({ tenderId: tender.id, docId: doc.id, page: 1, title: tender.title })}>
              <Eye className="mr-1.5 size-3.5" />
              View
            </Button>
          )}
          <ButtonLink href={doc.url} external variant="outline" size="sm">
            <ExternalLink className="mr-1.5 size-3.5" />
            Portal
          </ButtonLink>
        </div>
      </CardContent>
    </Card>
  );
}

export function DocumentsTab({ tender }: { tender: TenderDetail }) {
  const documents = useTenderDocuments(tender.id);

  if (documents.isLoading) return <Skeleton className="h-64 w-full" />;
  if (documents.isError || !documents.data) {
    return (
      <ErrorState title="Could not load the documents" description={describeError(documents.error)} onRetry={() => void documents.refetch()} />
    );
  }

  const docs = documents.data;
  const anyRead = docs.some((doc) => doc.status === "chunked" || doc.status === "extracted");

  if (docs.length === 0) {
    // Nothing has been read yet, so there are no records of ours. The portal's own list is all there is to show.
    const listed = tender.documents;
    if (listed.length === 0) {
      return (
        <p className="py-10 text-center text-sm text-muted-foreground">
          The portal lists no documents for this tender. Collect it again from the Collect and read page.
        </p>
      );
    }
    return (
      <div className="space-y-4">
        <ReadAndBrief
          tenderId={tender.id}
          title="These documents have not been read yet"
          description="Reading downloads each PDF, scans pages without text with OCR, and stores the passages so you can ask questions. It does not write a brief."
          actionLabel="Read the documents only"
          makeBriefs={false}
          costNote="about 1 minute and a few cents"
          variant="outline"
        />
        <div className="space-y-2">
          {listed.map((doc, index) => (
            <Card key={`${doc.url}-${index}`} size="sm">
              <CardContent className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <p className="truncate font-medium" title={doc.label}>
                    {doc.label}
                  </p>
                  {showKindBadge(doc.label, doc.kind) && <Badge variant="secondary">{DOCUMENT_KIND_LABEL[doc.kind]}</Badge>}
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span className="size-2 rounded-full bg-gray-400" aria-hidden="true" />
                    {STATUS.pending.label}
                  </span>
                </div>
                <ButtonLink href={doc.url} external variant="outline" size="sm">
                  <ExternalLink className="mr-1.5 size-3.5" />
                  Portal
                </ButtonLink>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {!anyRead && (
        <ReadAndBrief
          tenderId={tender.id}
          title="These documents have not been read yet"
          description="Reading downloads each PDF, scans pages without text with OCR, and stores the passages so you can ask questions. It does not write a brief."
          actionLabel="Read the documents only"
          makeBriefs={false}
          costNote="about 1 minute and a few cents"
          variant="outline"
        />
      )}
      <div className="space-y-2">
        {docs.map((doc) => (
          <DocumentRow key={doc.id} doc={doc} tender={tender} />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Drawings are listed but not read. The PDF opens inside bid-setu, and every source link in the brief and in answers
        opens the same viewer at the cited page.
      </p>
    </div>
  );
}
