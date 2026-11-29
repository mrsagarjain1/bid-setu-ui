"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, DatabaseZap, Download, KeyRound, Loader2 } from "lucide-react";
import { describeError } from "@/lib/api-client";
import { formatIst } from "@/lib/format";
import { useExpireStale, useIngestRuns, useScrapeRuns, useStartIngest, useTriggerScrape } from "@/lib/hooks/use-actions";
import { useSources, useUiConfig } from "@/lib/hooks/use-tenders";
import type { IngestRun, ScrapeRun, SourceId } from "@/lib/api-types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { IngestProgress } from "@/components/brief/ingest-progress";
import { ConfirmationDialog } from "@/components/shared/confirmation-dialog";

const BATCH_RUN_KEY = "bid-setu:ingest-run:batch";
/** About what one brief costs at the model's price (measured on 9 real tenders). */
const BRIEF_COST_USD = 0.8;

function Checkbox({ id, checked, onChange, label, hint }: { id: string; checked: boolean; onChange: (value: boolean) => void; label: string; hint: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 size-4 rounded border-input accent-[var(--primary)]"
      />
      <label htmlFor={id} className="cursor-pointer text-sm">
        <span className="font-medium">{label}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </label>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const good = status === "completed";
  const bad = status === "failed" || status.startsWith("blocked");
  return (
    <Badge variant={good ? "default" : bad ? "destructive" : "secondary"} className="capitalize">
      {status.replace(/_/g, " ")}
    </Badge>
  );
}

// ----------------------------------------------------------------------------- collect

function CollectCard() {
  const sources = useSources();
  const scrape = useTriggerScrape();
  const [source, setSource] = useState<SourceId>("nhidcl");
  const [pages, setPages] = useState("2");
  const [result, setResult] = useState<ScrapeRun | null>(null);

  const live = (sources.data ?? []).filter((item) => item.enabled);
  const pageCount = Math.min(Math.max(Number(pages) || 1, 1), 5);

  function run() {
    setResult(null);
    scrape.mutate(
      { source, request: { max_pages: pageCount, fetch_details: true } },
      {
        onSuccess: (data) => setResult(Array.isArray(data) ? (data[0] ?? null) : data),
        onError: (error) => toast.error(describeError(error)),
      },
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Download className="size-4" /> Collect tenders
        </CardTitle>
        <CardDescription>
          Reads the portal&apos;s tender list and each tender&apos;s page, and adds new tenders. It costs nothing, and takes about 30
          seconds for each page of the list.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="scrape-source">Portal</Label>
            <select
              id="scrape-source"
              value={source}
              onChange={(event) => setSource(event.target.value as SourceId)}
              className="h-8 w-44 rounded-lg border border-input bg-transparent px-2.5 text-sm"
            >
              {(live.length > 0 ? live : [{ source: "nhidcl" as SourceId, name: "NHIDCL" }]).map((item) => (
                <option key={item.source} value={item.source} title={item.name}>
                  {item.source.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="scrape-pages">Pages of the list (1 to 5)</Label>
            <Input id="scrape-pages" type="number" min={1} max={5} value={pages} onChange={(event) => setPages(event.target.value)} className="w-28" />
          </div>
          <Button onClick={run} disabled={scrape.isPending}>
            {scrape.isPending ? (
              <>
                <Loader2 className="mr-1.5 size-4 animate-spin" /> Collecting...
              </>
            ) : (
              "Collect now"
            )}
          </Button>
        </div>

        {result && (
          <div
            className={
              result.status === "completed"
                ? "rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-950"
                : "rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900"
            }
            role="status"
          >
            <p className="flex items-center gap-2 font-medium">
              {result.status === "completed" ? <CheckCircle2 className="size-4 text-green-600" /> : <AlertTriangle className="size-4 text-red-600" />}
              {result.status === "completed" ? "Done." : `Stopped: ${result.status.replace(/_/g, " ")}`}
            </p>
            <p className="mt-1">
              {result.pages_fetched} portal pages fetched (the list and each tender&apos;s own page). {result.tenders_found} tenders found:{" "}
              {result.tenders_inserted} new, {result.tenders_updated} changed, {result.tenders_unchanged} unchanged, {result.tenders_expired_marked} marked expired.
            </p>
            {(result.error_message || result.block_reason) && <p className="mt-1 text-xs">{result.error_message ?? result.block_reason}</p>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ----------------------------------------------------------------------------- read documents

function ReadCard() {
  const start = useStartIngest();
  const [limit, setLimit] = useState("5");
  const [makeBriefs, setMakeBriefs] = useState(false);
  const [force, setForce] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [runId, setRunId] = useState<string | null>(null);

  // The run id is kept for this browser tab, so coming back to the page shows the same progress.
  useEffect(() => {
    setRunId(window.sessionStorage.getItem(BATCH_RUN_KEY));
  }, []);

  const count = Math.min(Math.max(Math.floor(Number(limit)) || 1, 1), 50);
  const cost = makeBriefs ? `about $${(count * BRIEF_COST_USD).toFixed(1)} in model cost` : "a few cents";

  function begin() {
    setConfirming(false);
    start.mutate(
      { limit: count, force, make_briefs: makeBriefs },
      {
        onSuccess: (run) => {
          window.sessionStorage.setItem(BATCH_RUN_KEY, run.run_id);
          setRunId(run.run_id);
        },
        onError: (error) => toast.error(describeError(error)),
      },
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DatabaseZap className="size-4" /> Read documents
        </CardTitle>
        <CardDescription>
          Downloads the documents of the active tenders that close soonest, reads scanned pages with OCR, and stores the passages so
          questions can be answered. Documents that were read already are skipped.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {runId ? (
          <IngestProgress
            runId={runId}
            onDismiss={() => {
              window.sessionStorage.removeItem(BATCH_RUN_KEY);
              setRunId(null);
            }}
          />
        ) : (
          <>
            <div className="flex flex-wrap items-end gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="ingest-limit">How many tenders (1 to 50)</Label>
                <Input id="ingest-limit" type="number" min={1} max={50} value={limit} onChange={(event) => setLimit(event.target.value)} className="w-28" />
              </div>
            </div>
            <Checkbox
              id="make-briefs"
              checked={makeBriefs}
              onChange={setMakeBriefs}
              label="Also write the brief of each tender"
              hint="About $0.8 and 1 to 2 minutes per tender. Without it, reading costs a few cents and the tenders can be asked about."
            />
            <Checkbox
              id="force"
              checked={force}
              onChange={setForce}
              label="Read everything again"
              hint="Downloads and reads documents that did not change. Use it only after the reading rules changed."
            />
            <Button onClick={() => setConfirming(true)} disabled={start.isPending}>
              {start.isPending ? "Starting..." : "Start reading"}
            </Button>
          </>
        )}
      </CardContent>

      <ConfirmationDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Start reading documents"
        description={`This reads up to ${count} ${count === 1 ? "tender" : "tenders"}${makeBriefs ? " and writes their briefs" : ""}. Cost: ${cost}. It runs on the server, so you can leave this page. Only one run can go at a time.`}
        confirmLabel="Start"
        onConfirm={begin}
      />
    </Card>
  );
}

// ----------------------------------------------------------------------------- history

function RunsTable({ title, children, empty }: { title: string; children: React.ReactNode; empty: boolean }) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      {empty ? (
        <p className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">Nothing yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[36rem] border-collapse text-left text-sm">{children}</table>
        </div>
      )}
    </section>
  );
}

function HistoryCard() {
  const ingest = useIngestRuns(8);
  const scrapes = useScrapeRuns(8);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent runs</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {ingest.isError || scrapes.isError ? (
          <p className="text-sm text-destructive">{describeError(ingest.error ?? scrapes.error)}</p>
        ) : ingest.isLoading || scrapes.isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : (
          <>
            <RunsTable title="Reading documents" empty={(ingest.data ?? []).length === 0}>
              <thead className="bg-muted/50 text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Started</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">Tenders</th>
                  <th className="px-3 py-2 font-medium">Documents new / unchanged / failed</th>
                  <th className="px-3 py-2 font-medium">Passages</th>
                  <th className="px-3 py-2 font-medium">Briefs</th>
                </tr>
              </thead>
              <tbody>
                {(ingest.data ?? []).map((run: IngestRun) => (
                  <tr key={run.run_id} className="border-t border-border">
                    <td className="px-3 py-2 whitespace-nowrap">{formatIst(run.started_at)}</td>
                    <td className="px-3 py-2">
                      <StatusBadge status={run.status} />
                    </td>
                    <td className="px-3 py-2 tabular-nums">{run.tenders_done} / {run.tenders_total}</td>
                    <td className="px-3 py-2 tabular-nums">
                      {run.documents_new + run.documents_updated} / {run.documents_unchanged} / {run.documents_failed}
                    </td>
                    <td className="px-3 py-2 tabular-nums">{run.chunks_written}</td>
                    <td className="px-3 py-2 tabular-nums">{run.briefs_generated}{run.briefs_failed ? ` (${run.briefs_failed} failed)` : ""}</td>
                  </tr>
                ))}
              </tbody>
            </RunsTable>

            <RunsTable title="Collecting tenders" empty={(scrapes.data ?? []).length === 0}>
              <thead className="bg-muted/50 text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Started</th>
                  <th className="px-3 py-2 font-medium">Portal</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">Pages</th>
                  <th className="px-3 py-2 font-medium">Found / new / changed</th>
                </tr>
              </thead>
              <tbody>
                {(scrapes.data ?? []).map((run: ScrapeRun) => (
                  <tr key={run.run_id} className="border-t border-border">
                    <td className="px-3 py-2 whitespace-nowrap">{formatIst(run.started_at)}</td>
                    <td className="px-3 py-2 uppercase">{run.source}</td>
                    <td className="px-3 py-2">
                      <StatusBadge status={run.status} />
                    </td>
                    <td className="px-3 py-2 tabular-nums">{run.pages_fetched}</td>
                    <td className="px-3 py-2 tabular-nums">
                      {run.tenders_found} / {run.tenders_inserted} / {run.tenders_updated}
                    </td>
                  </tr>
                ))}
              </tbody>
            </RunsTable>
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ----------------------------------------------------------------------------- maintenance

function MaintenanceCard() {
  const expire = useExpireStale();
  const [confirming, setConfirming] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Maintenance</CardTitle>
        <CardDescription>
          A tender whose bid due date has passed is marked expired the next time the portal is scraped. This does it now, without
          scraping.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="outline" onClick={() => setConfirming(true)} disabled={expire.isPending}>
          {expire.isPending ? "Working..." : "Mark past-due tenders as expired"}
        </Button>
      </CardContent>
      <ConfirmationDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Mark past-due tenders as expired"
        description="Active tenders whose bid due date is in the past are changed to expired. They stay in the list under the Expired filter."
        confirmLabel="Mark them"
        onConfirm={() => {
          setConfirming(false);
          expire.mutate(undefined, {
            onSuccess: (data) => toast.success(`${data.marked_expired} ${data.marked_expired === 1 ? "tender" : "tenders"} marked expired.`),
            onError: (error) => toast.error(describeError(error)),
          });
        }}
      />
    </Card>
  );
}

export default function AdminPage() {
  const config = useUiConfig();
  const keyMissing = config.data?.keyConfigured === false;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Collect and read</h1>
        <p className="mt-1 text-muted-foreground">
          Bring new tenders in, read their documents, and write briefs. Reading and briefs call the language model or the embedding
          service, so each action says what it costs before it starts.
        </p>
      </header>

      {keyMissing && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          <KeyRound className="mt-0.5 size-4 shrink-0 text-red-600" />
          <p>
            The UI has no API key, so everything on this page will be refused.{" "}
            <Link href="/settings" className="font-medium underline underline-offset-2">
              Open Settings
            </Link>{" "}
            to see how to set it.
          </p>
        </div>
      )}

      <CollectCard />
      <ReadCard />
      <HistoryCard />
      <MaintenanceCard />
    </div>
  );
}
