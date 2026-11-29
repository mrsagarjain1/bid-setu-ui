"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DEFAULT_FILTERS, filtersToSearch, parseFilters, type TenderFilterState } from "@/lib/tender-filters";

/** The tender list filters, kept in the address so Back returns to the same filtered page. */
export function useTenderFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filters = useMemo(() => parseFilters(new URLSearchParams(searchParams.toString())), [searchParams]);

  const update = useCallback(
    (patch: Partial<TenderFilterState>) => {
      // Changing any filter goes back to the first page; changing only the page keeps the filters.
      const changesFilter = Object.keys(patch).some((key) => key !== "page");
      const next = { ...filters, ...patch, page: patch.page ?? (changesFilter ? 1 : filters.page) };
      const query = filtersToSearch(next).toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [filters, pathname, router],
  );

  const clear = useCallback(() => {
    router.replace(pathname, { scroll: false });
  }, [pathname, router]);

  return { filters, update, clear, defaults: DEFAULT_FILTERS };
}
