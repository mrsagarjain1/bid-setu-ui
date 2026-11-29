"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { DocumentSheet } from "@/components/documents/document-sheet";

export interface OpenDocumentRequest {
  tenderId: string;
  docId: string;
  /** The page to show first (PDF page number, starting at 1). */
  page?: number;
  /** Words to point out on that page (a citation's quote). */
  quote?: string | null;
  /** A line under the title, usually the tender's name. */
  title?: string;
}

export type ViewerRequest = OpenDocumentRequest & { nonce: number };

interface DocumentViewerContextValue {
  open: (request: OpenDocumentRequest) => void;
}

const DocumentViewerContext = createContext<DocumentViewerContextValue | null>(null);

/** Open the document viewer (a panel on the right) from anywhere inside the app. */
export function useDocumentViewer(): DocumentViewerContextValue {
  const value = useContext(DocumentViewerContext);
  if (!value) throw new Error("useDocumentViewer must be used inside DocumentViewerProvider");
  return value;
}

export function DocumentViewerProvider({ children }: { children: React.ReactNode }) {
  const [request, setRequest] = useState<ViewerRequest | null>(null);
  const [open, setOpen] = useState(false);
  const counter = useRef(0);

  const openViewer = useCallback((next: OpenDocumentRequest) => {
    counter.current += 1;
    setRequest({ ...next, nonce: counter.current });
    setOpen(true);
  }, []);

  const value = useMemo(() => ({ open: openViewer }), [openViewer]);

  return (
    <DocumentViewerContext.Provider value={value}>
      {children}
      <DocumentSheet request={request} open={open} onOpenChange={setOpen} />
    </DocumentViewerContext.Provider>
  );
}
