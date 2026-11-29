"use client";

import { Suspense } from "react";
import { motion } from "framer-motion";
import { FileText } from "lucide-react";
import { describeError } from "@/lib/api-client";
import { useTenders } from "@/lib/hooks/use-tenders";
import { useTenderFilters } from "@/lib/hooks/use-tender-filters";
import { activeFilterCount, filtersToParams } from "@/lib/tender-filters";
import { TenderCardView } from "@/components/tenders/tender-card";
import { TenderFiltersBar } from "@/components/tenders/tender-filters-bar";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Pagination } from "@/components/shared/pagination";
import { SkeletonCard } from "@/components/shared/skeleton-card";

const PAGE_SIZE = 12;

function TendersView() {
  const { filters, update, clear } = useTenderFilters();
  const { data, isLoading, isError, error, refetch, isPlaceholderData } = useTenders(
    filtersToParams(filters, PAGE_SIZE),
  );

  const tenders = data?.items ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Tenders</h1>
        <p className="mt-1 text-muted-foreground">Road tenders collected from the portals. Open one for its brief, dates and documents.</p>
      </header>

      <TenderFiltersBar filters={filters} onChange={update} onClear={clear} />

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <SkeletonCard key={index} lines={5} />
          ))}
        </div>
      ) : isError ? (
        <ErrorState title="Could not load tenders" description={describeError(error)} onRetry={() => void refetch()} />
      ) : tenders.length === 0 ? (
        <EmptyState
          icon={<FileText className="size-12" />}
          title="No tenders found"
          description={
            activeFilterCount(filters) > 0
              ? "Try removing a filter or widening the search."
              : "Nothing has been collected yet. Run a scrape from the Collect & read page."
          }
          action={activeFilterCount(filters) > 0 ? { label: "Clear all filters", onClick: clear } : undefined}
        />
      ) : (
        <>
          <motion.div
            className={`grid grid-cols-1 gap-4 transition-opacity md:grid-cols-2 xl:grid-cols-3 ${isPlaceholderData ? "opacity-60" : ""}`}
            initial="hidden"
            animate="visible"
            variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.04 } } }}
            key={`${filters.page}-${tenders[0]?.id}`}
          >
            {tenders.map((tender) => (
              <motion.div
                key={tender.id}
                variants={{
                  hidden: { opacity: 0, y: 10 },
                  visible: { opacity: 1, y: 0, transition: { duration: 0.25 } },
                }}
              >
                <TenderCardView tender={tender} />
              </motion.div>
            ))}
          </motion.div>

          {pagination && (
            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.total_pages}
              totalCount={pagination.total}
              onPageChange={(page) => update({ page })}
            />
          )}
        </>
      )}
    </div>
  );
}

export default function TendersPage() {
  return (
    <Suspense fallback={<SkeletonCard lines={6} />}>
      <TendersView />
    </Suspense>
  );
}
