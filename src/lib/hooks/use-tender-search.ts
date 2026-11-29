"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getTenders } from "@/lib/api-client";
import { useDebounced } from "@/lib/hooks/use-debounced";

/** Tenders that match the typed words (the first ten when nothing is typed), for a picker. */
export function useTenderSearch(term: string, enabled = true) {
  const typed = term.trim();
  const search = useDebounced(typed, 300);
  const query = useQuery({
    queryKey: ["tender-search", search],
    queryFn: ({ signal }) =>
      getTenders({ q: search || undefined, status: "all", page_size: 10, sort: "closing_soon" }, signal),
    enabled,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
    retry: false,
  });
  return {
    items: query.data?.items ?? [],
    isLoading: query.isFetching || typed !== search,
    isError: query.isError,
  };
}
