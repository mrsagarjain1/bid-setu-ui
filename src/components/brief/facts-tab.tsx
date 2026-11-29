"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Search } from "lucide-react";
import { describeError } from "@/lib/api-client";
import { FACT_GROUPS, GROUP_NOTE, buildFactRows, filterFactRows, kindLabel, type FactRow } from "@/lib/facts";
import { useTenderBrief } from "@/lib/hooks/use-tenders";
import type { TenderDetail } from "@/lib/api-types";
import { Badge } from "@/components/ui/badge";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { ReadAndBrief } from "@/components/brief/read-and-brief";
import { SourceChip } from "@/components/documents/source-chip";

function FactItem({ row, tender }: { row: FactRow; tender: TenderDetail }) {
  const source = row.source;
  return (
    <li className="rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
            {row.label}
            {row.kind && <Badge variant="outline">{kindLabel(row.kind)}</Badge>}
          </p>
          {row.text !== row.label && <p className="mt-0.5 text-sm">{row.text}</p>}
          {row.note && <p className="mt-0.5 text-xs text-muted-foreground">{row.note}</p>}
        </div>
        {source && (
          <div className="flex shrink-0 items-center gap-1.5">
            {source.verified && (
              <span title="The quote was found on this page" className="text-green-600">
                <CheckCircle2 className="size-4" aria-label="Quote checked" />
              </span>
            )}
            <SourceChip
              tenderId={tender.id}
              tenderTitle={tender.title}
              docId={source.doc_id}
              docLabel={source.doc_label ?? "Document"}
              page={source.page}
              quote={source.quote}
            />
          </div>
        )}
      </div>
      {source?.quote && (
        <blockquote className="mt-2 line-clamp-3 border-l-2 border-primary/30 pl-3 text-xs text-muted-foreground italic">
          &ldquo;{source.quote}&rdquo;
          {source.from_ocr && <span className="ml-1 not-italic">(read by OCR)</span>}
        </blockquote>
      )}
    </li>
  );
}

export function FactsTab({ tender }: { tender: TenderDetail }) {
  const brief = useTenderBrief(tender.id, "full");
  const [query, setQuery] = useState("");

  const rows = useMemo(() => (brief.data?.facts ? buildFactRows(brief.data.facts) : []), [brief.data]);
  const shown = useMemo(() => filterFactRows(rows, query), [rows, query]);

  if (brief.isLoading) return <Skeleton className="h-96 w-full" />;
  if (brief.isError || !brief.data) {
    return <ErrorState title="Could not load the facts" description={describeError(brief.error)} onRetry={() => void brief.refetch()} />;
  }
  if (brief.data.status === "not_ready" || rows.length === 0) {
    return (
      <ReadAndBrief
        tenderId={tender.id}
        title="The facts come from the brief"
        description="Each fact shows the exact words and the page it was taken from. Make the brief to see them."
        actionLabel="Read the documents and make the brief"
        makeBriefs
        costNote="about 1 to 2 minutes and about $0.8 in model cost"
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <InputGroup className="w-full sm:max-w-sm">
          <InputGroupAddon align="inline-start">
            <Search className="size-4 text-muted-foreground" />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Search the facts, for example net worth"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search the facts"
          />
        </InputGroup>
        <p className="text-xs text-muted-foreground">
          {brief.data.facts_verified} of {brief.data.facts_total} facts passed the quote check. Only those are shown.
        </p>
      </div>

      {shown.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No fact matches &ldquo;{query}&rdquo;.</p>}

      {FACT_GROUPS.map((group) => {
        const inGroup = shown.filter((row) => row.group === group);
        if (inGroup.length === 0) return null;
        return (
          <section key={group} aria-label={group} className="space-y-2">
            <h2 className="text-sm font-semibold">
              {group} <span className="font-normal text-muted-foreground">({inGroup.length})</span>
            </h2>
            {GROUP_NOTE[group] && <p className="text-xs text-muted-foreground">{GROUP_NOTE[group]}</p>}
            <ul className="space-y-2">
              {inGroup.map((row) => (
                <FactItem key={row.id} row={row} tender={tender} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
