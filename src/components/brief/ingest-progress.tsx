"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { describeError } from "@/lib/api-client";
import { useIngestRun } from "@/lib/hooks/use-actions";
import { queryKeys } from "@/lib/query-keys";
import type { IngestRun } from "@/lib/api-types";
import { Button } from "@/components/ui/button";

function elapsedLabel(startedAt: string, now: number): string {
  const seconds = Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function Counters({ run }: { run: IngestRun }) {
  const read = run.documents_new + run.documents_updated;
  const items = [
    { label: "documents read", value: read },
    { label: "unchanged", value: run.documents_unchanged },
    { label: "passages stored", value: run.chunks_written },
    { label: "pages by OCR", value: run.ocr_pages },
    ...(run.make_briefs ? [{ label: "briefs made", value: run.briefs_generated }] : []),
  ];
  return (
    <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-5">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-xs text-muted-foreground">{item.label}</dt>
          <dd className="font-semibold tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

interface IngestProgressProps {
  runId: string;
  /** Called once when the run has ended (finished, partly failed or failed). */
  onFinished?: (run: IngestRun) => void;
  /** Lets the user close the box after the run ended. */
  onDismiss?: () => void;
}

/** Follows one background run: documents downloaded, read, chunked and (optionally) the brief. */
export function IngestProgress({ runId, onFinished, onDismiss }: IngestProgressProps) {
  const queryClient = useQueryClient();
  const run = useIngestRun(runId);
  const data = run.data;
  const [now, setNow] = useState(() => Date.now());
  const reported = useRef(false);

  const running = data?.status === "running";

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (!data || data.status === "running" || reported.current) return;
    reported.current = true;
    // New passages and a new brief change what the tender pages and the lists show.
    void queryClient.invalidateQueries({ queryKey: queryKeys.tenders.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.stats });
    onFinished?.(data);
  }, [data, onFinished, queryClient]);

  if (run.isError) {
    return (
      <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
        <p className="font-medium">Could not follow this run</p>
        <p className="mt-1 text-muted-foreground">{describeError(run.error)}</p>
        {onDismiss && (
          <Button className="mt-3" size="sm" variant="outline" onClick={onDismiss}>
            Close
          </Button>
        )}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-border p-4 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Starting...
      </div>
    );
  }

  if (data.status === "running") {
    return (
      <div className="rounded-lg border border-primary/30 bg-primary/5 p-4" role="status" aria-live="polite">
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Loader2 className="size-4 animate-spin text-primary" />
            {data.make_briefs ? "Reading the documents and writing the brief..." : "Reading the documents..."}
          </p>
          <span className="text-xs tabular-nums text-muted-foreground">{elapsedLabel(data.started_at, now)}</span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-primary/15">
          <div className="h-full w-1/3 animate-[progress-slide_1.4s_ease-in-out_infinite] rounded-full bg-primary" />
        </div>
        <Counters run={data} />
        <p className="mt-3 text-xs text-muted-foreground">
          You can leave this page. The work continues on the server, and this box returns when you come back.
        </p>
      </div>
    );
  }

  const good = data.status === "completed";
  return (
    <div
      className={
        good
          ? "rounded-lg border border-green-200 bg-green-50 p-4 text-green-950"
          : "rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-950"
      }
      role="status"
    >
      <p className="flex items-center gap-2 text-sm font-medium">
        {good ? <CheckCircle2 className="size-4 text-green-600" /> : <AlertTriangle className="size-4 text-amber-600" />}
        {good
          ? data.make_briefs && data.briefs_generated === 0
            ? "Documents read. No new brief was needed."
            : "Done."
          : data.status === "partial"
            ? "Finished with some problems."
            : "The run failed."}
      </p>
      <Counters run={data} />
      {(data.errors.length > 0 || data.error_message) && (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-xs">
          {data.error_message && <li>{data.error_message}</li>}
          {data.errors.slice(0, 5).map((message, index) => (
            <li key={index}>{message}</li>
          ))}
        </ul>
      )}
      {onDismiss && (
        <Button className="mt-3" size="sm" variant="outline" onClick={onDismiss}>
          Close
        </Button>
      )}
    </div>
  );
}
