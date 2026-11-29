"use client";

import { useCallback, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/esm/Page/AnnotationLayer.css";
import "react-pdf/dist/esm/Page/TextLayer.css";
import { FileWarning } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

// The PDF.js worker reads and draws the pages away from the main thread.
pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

interface PdfPageProps {
  url: string;
  page: number;
  width: number;
  onPageCount: (count: number) => void;
}

/** One page of a PDF. Loaded on its own because react-pdf needs the browser. Give it `key={url}`. */
export default function PdfPage({ url, page, width, onPageCount }: PdfPageProps) {
  const [failed, setFailed] = useState(false);

  const handleLoad = useCallback(
    ({ numPages }: { numPages: number }) => {
      setFailed(false);
      onPageCount(numPages);
    },
    [onPageCount],
  );

  if (failed) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
        <FileWarning className="mb-3 size-10" />
        <p className="text-sm font-medium">The PDF could not be loaded</p>
        <p className="mt-1 text-xs">Try the Text tab, or open the document on the portal.</p>
      </div>
    );
  }

  return (
    <Document
      file={url}
      onLoadSuccess={handleLoad}
      onLoadError={() => setFailed(true)}
      loading={<Skeleton className="h-[600px] w-full" />}
    >
      <Page
        pageNumber={page}
        width={Math.max(width, 280)}
        loading={<Skeleton className="h-[600px] w-full" />}
        className="mx-auto w-fit overflow-hidden rounded-md border border-border shadow-sm"
      />
    </Document>
  );
}
