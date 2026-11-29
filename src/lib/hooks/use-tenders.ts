"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  getBrief,
  getDocumentPage,
  getDocuments,
  getFilters,
  getSources,
  getStats,
  getTender,
  getTenders,
  getTimeline,
  getUiConfig,
} from "@/lib/api-client";
import type { BriefSize, TenderListParams } from "@/lib/api-types";
import { queryKeys } from "@/lib/query-keys";

export function useTenders(params: TenderListParams) {
  return useQuery({
    queryKey: queryKeys.tenders.list(params),
    queryFn: ({ signal }) => getTenders(params, signal),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useTender(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.tenders.detail(id),
    queryFn: () => getTender(id),
    enabled: enabled && id !== "",
    retry: false,
  });
}

export function useStats() {
  return useQuery({ queryKey: queryKeys.stats, queryFn: getStats, staleTime: 30_000 });
}

export function useFilters() {
  return useQuery({ queryKey: queryKeys.filters, queryFn: getFilters, staleTime: 5 * 60_000 });
}

export function useSources() {
  return useQuery({ queryKey: queryKeys.sources, queryFn: getSources, staleTime: 30_000 });
}

export function useTenderBrief(id: string, size: BriefSize = "full", enabled = true) {
  return useQuery({
    queryKey: queryKeys.tenders.brief(id, size),
    queryFn: () => getBrief(id, size),
    enabled: enabled && id !== "",
    retry: false,
  });
}

export function useTenderTimeline(id: string) {
  return useQuery({
    queryKey: queryKeys.tenders.timeline(id),
    queryFn: () => getTimeline(id),
    retry: false,
  });
}

export function useTenderDocuments(id: string) {
  return useQuery({
    queryKey: queryKeys.tenders.documents(id),
    queryFn: () => getDocuments(id),
    retry: false,
  });
}

export function useDocumentPage(tenderId: string, docId: string, page: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.tenders.page(tenderId, docId, page),
    queryFn: () => getDocumentPage(tenderId, docId, page),
    enabled,
    retry: false,
    staleTime: 10 * 60_000,
  });
}

export function useUiConfig() {
  return useQuery({ queryKey: queryKeys.uiConfig, queryFn: getUiConfig, retry: false, staleTime: 60_000 });
}
