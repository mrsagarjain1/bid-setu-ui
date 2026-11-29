"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  askAcross,
  askTender,
  expireStale,
  getIngestRun,
  getIngestRuns,
  getScrapeRuns,
  startIngest,
  triggerScrape,
} from "@/lib/api-client";
import type { IngestRequest, ScrapeRequest, SourceId } from "@/lib/api-types";
import { queryKeys } from "@/lib/query-keys";

/** Ask about one tender (tenderIds has one entry) or about several (empty means every tender). */
export function useAsk() {
  return useMutation({
    mutationFn: ({ question, tenderIds }: { question: string; tenderIds: string[] }) =>
      tenderIds.length === 1 ? askTender(tenderIds[0], question) : askAcross(question, tenderIds),
    // The chat shows the error inside the conversation.
    meta: { skipGlobalErrorHandler: true },
  });
}

export function useStartIngest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: Partial<IngestRequest>) => startIngest(request),
    // The buttons that start a run show their own error.
    meta: { skipGlobalErrorHandler: true },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "ingest-runs"] });
    },
  });
}

/** One ingest run. While it runs the page asks again every 3 seconds. */
export function useIngestRun(runId: string | null) {
  return useQuery({
    queryKey: queryKeys.admin.ingestRun(runId ?? "none"),
    queryFn: () => getIngestRun(runId as string),
    enabled: runId !== null,
    retry: false,
    staleTime: 0,
    refetchInterval: (query) => (query.state.data?.status === "running" ? 3_000 : false),
  });
}

export function useIngestRuns(limit = 10) {
  return useQuery({
    queryKey: queryKeys.admin.ingestRuns(limit),
    queryFn: () => getIngestRuns(limit),
    retry: false,
    staleTime: 10_000,
  });
}

export function useScrapeRuns(limit = 10) {
  return useQuery({
    queryKey: queryKeys.admin.scrapeRuns(limit),
    queryFn: () => getScrapeRuns(limit),
    retry: false,
    staleTime: 10_000,
  });
}

export function useTriggerScrape() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ source, request }: { source: SourceId | "all"; request?: ScrapeRequest }) =>
      triggerScrape(source, request),
    meta: { skipGlobalErrorHandler: true },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "scrape-runs"] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.tenders.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.stats });
      void queryClient.invalidateQueries({ queryKey: queryKeys.sources });
    },
  });
}

export function useExpireStale() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: expireStale,
    meta: { skipGlobalErrorHandler: true },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tenders.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.stats });
    },
  });
}
