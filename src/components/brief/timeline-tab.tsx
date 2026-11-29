"use client";

import { AlertTriangle, CalendarPlus, Info } from "lucide-react";
import { calendarUrl, describeError } from "@/lib/api-client";
import { formatDay, formatIst } from "@/lib/format";
import { useTenderTimeline } from "@/lib/hooks/use-tenders";
import type { TenderDetail, TimelineEvent } from "@/lib/api-types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { ButtonLink } from "@/components/shared/button-link";
import { SourceChip } from "@/components/documents/source-chip";

function EventItem({ event, tender }: { event: TimelineEvent; tender: TenderDetail }) {
  const changes = event.changes ?? [];
  const changed = changes.length > 0;
  const current = event.current_at ? formatIst(event.current_at, event.has_time) : null;
  const original = event.original_at ? formatIst(event.original_at, event.has_time) : null;
  const isBidDue = event.event === "bid_due";

  return (
    <li className="relative pl-8">
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-4 left-0 size-3 rounded-full border-2 bg-background",
          isBidDue ? "border-primary bg-primary" : changed ? "border-amber-400 bg-amber-400" : "border-border",
        )}
      />
      <div className={cn("rounded-lg border p-3", isBidDue && "border-primary/40 bg-primary/5")}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-medium">{event.label}</p>
          {current ? (
            <p className="text-sm font-semibold">{current}</p>
          ) : (
            <p className="text-sm text-muted-foreground">No fixed date</p>
          )}
        </div>

        {changed && original && original !== current && (
          <p className="mt-0.5 text-xs text-muted-foreground">
            Originally <span className="line-through">{original}</span>
          </p>
        )}
        {event.note && <p className="mt-1 text-xs text-muted-foreground">{event.note}</p>}
        {event.derived && (
          <Badge variant="outline" className="mt-1.5">
            Worked out from a rule in the documents
          </Badge>
        )}

        {changed && (
          <ol className="mt-3 space-y-1.5 border-l-2 border-amber-200 pl-3 text-xs">
            {changes.map((change, index) => (
              <li key={index} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-medium">
                  {change.corrigendum_label}
                  {change.issued_on ? `, issued ${formatDay(change.issued_on)}` : ""}:
                </span>
                <span className="text-muted-foreground">
                  {change.old_at ? formatIst(change.old_at, event.has_time) : "not stated"} to{" "}
                  <span className="font-medium text-foreground">
                    {change.new_at ? formatIst(change.new_at, event.has_time) : "not stated"}
                  </span>
                </span>
                <SourceChip
                  tenderId={tender.id}
                  tenderTitle={tender.title}
                  docId={change.source.doc_id}
                  docLabel={change.source.doc_label ?? change.corrigendum_label}
                  page={change.source.page}
                  quote={change.source.quote}
                />
              </li>
            ))}
          </ol>
        )}

        {!changed && event.source && (
          <div className="mt-2">
            <SourceChip
              tenderId={tender.id}
              tenderTitle={tender.title}
              docId={event.source.doc_id}
              docLabel={event.source.doc_label ?? "Document"}
              page={event.source.page}
              quote={event.source.quote}
            />
          </div>
        )}
      </div>
    </li>
  );
}

export function TimelineTab({ tender }: { tender: TenderDetail }) {
  const timeline = useTenderTimeline(tender.id);

  if (timeline.isLoading) return <Skeleton className="h-96 w-full" />;
  if (timeline.isError || !timeline.data) {
    return <ErrorState title="Could not load the dates" description={describeError(timeline.error)} onRetry={() => void timeline.refetch()} />;
  }

  const { timeline: data, message, source } = timeline.data;
  const events = data.events ?? [];
  const conflicts = data.conflicts ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {source === "brief"
            ? "Dates from the documents, with every corrigendum applied in order."
            : "Dates from the portal page. Read the documents to add corrigendum history and exact times."}
        </p>
        <ButtonLink href={calendarUrl(tender.id)} download variant="outline" size="sm">
          <CalendarPlus className="mr-1.5 size-3.5" />
          Add to calendar (.ics)
        </ButtonLink>
      </div>

      {message && source === "brief" && (
        <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
          {message}
        </p>
      )}

      {data.bid_due_extensions > 0 && (
        <p className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-950">
          <Info className="mt-0.5 size-4 shrink-0 text-sky-600" />
          The bid due date moved {data.bid_due_extensions} {data.bid_due_extensions === 1 ? "time" : "times"}
          {data.bid_due_extended_days ? `, ${data.bid_due_extended_days} days later in all` : ""}.
        </p>
      )}

      {conflicts.length > 0 && (
        <section aria-label="Dates that disagree" className="space-y-2">
          <h2 className="text-sm font-semibold">Dates that disagree</h2>
          <ul className="space-y-2">
            {conflicts.map((conflict, index) => (
              <li key={index} className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-950">
                <p>{conflict.message}</p>
                <div className="mt-1.5">
                  <SourceChip
                    tenderId={tender.id}
                    tenderTitle={tender.title}
                    docId={conflict.source.doc_id}
                    docLabel={conflict.source.doc_label ?? conflict.corrigendum_label}
                    page={conflict.source.page}
                    quote={conflict.source.quote}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {events.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No dates are available for this tender yet.</p>
      ) : (
        <ol className="relative space-y-4 before:absolute before:top-4 before:bottom-4 before:left-[5px] before:w-px before:bg-border">
          {events.map((event, index) => (
            <EventItem key={`${event.event}-${index}`} event={event} tender={tender} />
          ))}
        </ol>
      )}

      {tender.change_history.length > 0 && (
        <section aria-label="Changes seen on the portal" className="space-y-2">
          <h2 className="text-sm font-semibold">Changes seen on the portal</h2>
          <ul className="space-y-1.5 rounded-lg border border-border p-3 text-xs">
            {tender.change_history.map((change, index) => (
              <li key={index} className="flex flex-wrap gap-x-2">
                <span className="text-muted-foreground">{formatIst(change.recorded_at)}</span>
                <span className="font-medium">{change.field.replace(/_/g, " ")}:</span>
                <span>
                  {change.old_value ?? "none"} to {change.new_value ?? "none"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-xs text-muted-foreground">
        Every calendar entry says to read the portal for the latest date. Times are Indian Standard Time.
      </p>
    </div>
  );
}
