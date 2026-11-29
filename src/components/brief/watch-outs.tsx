"use client";

import { AlertTriangle, Info } from "lucide-react";
import type { WatchOut } from "@/lib/api-types";
import { cn } from "@/lib/utils";
import { SourceChip } from "@/components/documents/source-chip";

interface WatchOutsProps {
  items: readonly WatchOut[];
  tenderId: string;
  tenderTitle?: string;
}

/** Things to check before relying on the brief: dates that disagree, scans that were not read. */
export function WatchOuts({ items, tenderId, tenderTitle }: WatchOutsProps) {
  if (items.length === 0) return null;
  const ordered = [...items].sort((a, b) => Number(b.severity === "warning") - Number(a.severity === "warning"));

  return (
    <section aria-label="Things to check" className="space-y-2">
      <h2 className="text-sm font-semibold">Check before you rely on this</h2>
      <ul className="space-y-2">
        {ordered.map((item, index) => {
          const warning = item.severity === "warning";
          const Icon = warning ? AlertTriangle : Info;
          return (
            <li
              key={`${item.code}-${index}`}
              className={cn(
                "flex items-start gap-3 rounded-lg border px-3 py-2.5 text-sm",
                warning ? "border-amber-200 bg-amber-50 text-amber-950" : "border-sky-200 bg-sky-50 text-sky-950",
              )}
            >
              <Icon className={cn("mt-0.5 size-4 shrink-0", warning ? "text-amber-600" : "text-sky-600")} aria-hidden="true" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <p>{item.message}</p>
                {item.sources && item.sources.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {item.sources.map((source, sourceIndex) => (
                      <SourceChip
                        key={sourceIndex}
                        tenderId={tenderId}
                        tenderTitle={tenderTitle}
                        docId={source.doc_id}
                        docLabel={source.doc_label ?? "Document"}
                        page={source.page}
                        quote={source.quote}
                      />
                    ))}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
