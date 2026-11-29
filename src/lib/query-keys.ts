import type { BriefSize, TenderListParams } from "@/lib/api-types";

export const queryKeys = {
  health: ["health"] as const,
  uiConfig: ["ui-config"] as const,
  stats: ["stats"] as const,
  filters: ["filters"] as const,
  sources: ["sources"] as const,
  tenders: {
    all: ["tenders"] as const,
    list: (params: TenderListParams) => ["tenders", "list", params] as const,
    detail: (id: string) => ["tenders", "detail", id] as const,
    brief: (id: string, size: BriefSize) => ["tenders", "brief", id, size] as const,
    timeline: (id: string) => ["tenders", "timeline", id] as const,
    documents: (id: string) => ["tenders", "documents", id] as const,
    page: (id: string, docId: string, page: number) => ["tenders", "page", id, docId, page] as const,
  },
  admin: {
    ingestRuns: (limit: number) => ["admin", "ingest-runs", limit] as const,
    ingestRun: (id: string) => ["admin", "ingest-run", id] as const,
    scrapeRuns: (limit: number) => ["admin", "scrape-runs", limit] as const,
  },
} as const;
