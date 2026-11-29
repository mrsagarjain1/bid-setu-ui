"use client";

import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (page: number) => void;
}

/**
 * Generates an array of page numbers to display with ellipsis placeholders.
 * Shows first page, last page, and neighbors of the current page.
 */
function getPageNumbers(currentPage: number, totalPages: number): (number | "ellipsis-start" | "ellipsis-end")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: (number | "ellipsis-start" | "ellipsis-end")[] = [];

  // Always show first page
  pages.push(1);

  if (currentPage > 3) {
    pages.push("ellipsis-start");
  }

  // Show neighbors of current page
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (currentPage < totalPages - 2) {
    pages.push("ellipsis-end");
  }

  // Always show last page
  pages.push(totalPages);

  return pages;
}

export function Pagination({ currentPage, totalPages, totalCount, onPageChange }: PaginationProps) {
  // Edge case: no pages at all
  if (totalPages <= 0) {
    return null;
  }

  // Edge case: only one page - show count but no navigation buttons
  if (totalPages === 1) {
    return (
      <div className="flex items-center justify-center py-4">
        <p className="text-sm text-muted-foreground">
          <span className="tabular-nums transition-all duration-300">{totalCount}</span> {totalCount === 1 ? "result" : "results"}
        </p>
      </div>
    );
  }

  const pages = getPageNumbers(currentPage, totalPages);

  return (
    <nav
      role="navigation"
      aria-label="Pagination"
      className="flex flex-col items-center gap-3 py-4 sm:flex-row sm:justify-between"
    >
      <p className="text-sm text-muted-foreground">
        <span className="tabular-nums transition-all duration-300">{totalCount}</span> {totalCount === 1 ? "result" : "results"}
      </p>

      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label="Previous page"
        >
          <ChevronLeft className="size-4" />
        </Button>

        {pages.map((page) => {
          if (page === "ellipsis-start" || page === "ellipsis-end") {
            return (
              <span
                key={page}
                className="flex size-7 items-center justify-center"
                aria-hidden="true"
              >
                <MoreHorizontal className="size-4 text-muted-foreground" />
              </span>
            );
          }

          const isActive = page === currentPage;

          return (
            <Button
              key={page}
              variant={isActive ? "default" : "outline"}
              size="sm"
              onClick={() => onPageChange(page)}
              aria-label={`Page ${page}`}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "min-w-7 px-2",
                isActive && "pointer-events-none"
              )}
            >
              {page}
            </Button>
          );
        })}

        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          aria-label="Next page"
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </nav>
  );
}
