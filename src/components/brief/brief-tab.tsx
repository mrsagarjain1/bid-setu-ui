"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { describeError } from "@/lib/api-client";
import { extractSection, removeSection } from "@/lib/brief-markdown";
import { firstLines, formatIst } from "@/lib/format";
import { useTenderBrief } from "@/lib/hooks/use-tenders";
import type { TenderDetail } from "@/lib/api-types";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { MarkdownBrief } from "@/components/brief/markdown-brief";
import { ReadAndBrief } from "@/components/brief/read-and-brief";
import { WatchOuts } from "@/components/brief/watch-outs";

type Size = "one_page" | "full";

const SIZE_OPTIONS: { value: Size; label: string }[] = [
  { value: "one_page", label: "One page" },
  { value: "full", label: "Full, with corrigenda" },
];

export function BriefTab({ tender }: { tender: TenderDetail }) {
  const brief = useTenderBrief(tender.id, "full");
  const [size, setSize] = useState<Size>("one_page");

  if (brief.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (brief.isError || !brief.data) {
    return <ErrorState title="Could not load the brief" description={describeError(brief.error)} onRetry={() => void brief.refetch()} />;
  }

  const data = brief.data;
  // "Full" is the one-page brief plus what each corrigendum changed. A brief with no corrigenda has
  // nothing to add, so it gets no second button (the two would show the same thing).
  const corrigenda = data.full_markdown ? extractSection(data.full_markdown, "Corrigenda") : null;
  const view: Size = corrigenda ? size : "one_page";
  const markdown = view === "full" ? data.full_markdown : data.one_page_markdown;

  if (data.status === "not_ready" || !markdown) {
    return (
      <ReadAndBrief
        tenderId={tender.id}
        title="No brief for this tender yet"
        description="The brief is a one-page reading of the notice, the RFP and every corrigendum: the money, the dates after each change, who can bid and what to watch out for. Every fact links to the page it came from."
        actionLabel="Read the documents and make the brief"
        makeBriefs
        costNote="about 1 to 2 minutes and about $0.8 in model cost"
      />
    );
  }

  const lines = firstLines(data.five_line, 5);
  const documents = data.documents ?? [];
  // In the full view the corrigenda move to a card of their own above the brief, so they are cut out of its text.
  const body = removeSection(view === "full" ? removeSection(markdown, "Corrigenda") : markdown, "Watch out");
  const corrigendaCount = corrigenda ? (corrigenda.match(/^###\s/gm) ?? []).length : 0;

  return (
    <div className="space-y-6">
      {data.status === "stale" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <p className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
            {data.message ?? "A document changed after this brief was made."}
          </p>
          <ReadAndBrief
            tenderId={tender.id}
            title=""
            description=""
            actionLabel="Make the brief again"
            makeBriefs
            costNote="about 1 to 2 minutes and about $0.8 in model cost"
            variant="outline"
            compact
          />
        </div>
      )}

      {lines.length > 0 && (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="space-y-1.5">
            <p className="text-xs font-semibold tracking-wide text-primary uppercase">At a glance</p>
            {lines.map((line, index) => (
              <p key={index} className={cn("text-sm", index === 0 ? "font-semibold" : "text-foreground/90")}>
                {line}
              </p>
            ))}
          </CardContent>
        </Card>
      )}

      <WatchOuts items={data.watch_outs ?? []} tenderId={tender.id} tenderTitle={tender.title} />

      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {corrigenda && (
            <div className="flex items-center gap-1 rounded-lg border border-input p-0.5" role="group" aria-label="Brief size">
              {SIZE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={view === option.value}
                  onClick={() => setSize(option.value)}
                  className={cn(
                    "rounded-md px-3 py-1 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    view === option.value ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
          <p className="ml-auto text-xs text-muted-foreground">Click a source such as RFP, p.50 to read that page.</p>
        </div>

        <div className="space-y-4">
          {view === "full" && corrigenda && (
            <Card>
              <CardContent className="space-y-3">
                <div>
                  <h3 className="text-base font-semibold tracking-tight">What the corrigenda changed</h3>
                  {corrigendaCount > 0 && (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {corrigendaCount === 1 ? "1 document" : `${corrigendaCount} documents`} changed the original notice. The dates table
                      in the brief below shows where each date ended up.
                    </p>
                  )}
                </div>
                <MarkdownBrief markdown={corrigenda} tenderId={tender.id} tenderTitle={tender.title} documents={documents} />
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent>
              <MarkdownBrief markdown={body} tenderId={tender.id} tenderTitle={tender.title} documents={documents} />
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <p>
          Made {formatIst(data.generated_at)} with {data.model}. {data.facts_verified} of {data.facts_total} facts passed the
          quote check; the others were left out. The brief is a reading aid, not the tender: check the portal for the latest dates.
        </p>
        {data.status === "ready" && (
          <ReadAndBrief
            tenderId={tender.id}
            title=""
            description=""
            actionLabel="Make the brief again"
            makeBriefs
            force
            costNote="about 1 to 2 minutes and about $0.8 in model cost. Everything is downloaded and read again"
            variant="outline"
            compact
          />
        )}
      </div>
    </div>
  );
}
