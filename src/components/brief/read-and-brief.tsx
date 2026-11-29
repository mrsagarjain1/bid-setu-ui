"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";
import { describeError } from "@/lib/api-client";
import { useStartIngest } from "@/lib/hooks/use-actions";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/shared/confirmation-dialog";
import { IngestProgress } from "@/components/brief/ingest-progress";

const storageKey = (tenderId: string) => `bid-setu:ingest-run:${tenderId}`;

interface ReadAndBriefProps {
  tenderId: string;
  /** Heading of the box, for example "No brief yet". */
  title: string;
  description: string;
  actionLabel: string;
  /** True: read the documents and write the brief (about $0.8). False: read only (a few cents). */
  makeBriefs: boolean;
  /** Read everything again, even documents that did not change. */
  force?: boolean;
  /** "about $0.8 and 1 to 2 minutes", shown in the confirmation. */
  costNote: string;
  variant?: "default" | "outline";
  /** Only a small button, without the dashed box (for "make the brief again"). */
  compact?: boolean;
}

/**
 * A button that starts reading this tender's documents (and writing its brief) in the background,
 * after a confirmation that says what it costs, then follows the run. The run id is kept for this
 * browser tab, so coming back to the page shows the same progress.
 */
export function ReadAndBrief({
  tenderId,
  title,
  description,
  actionLabel,
  makeBriefs,
  force = false,
  costNote,
  variant = "default",
  compact = false,
}: ReadAndBriefProps) {
  const [runId, setRunId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const start = useStartIngest();

  useEffect(() => {
    setRunId(window.sessionStorage.getItem(storageKey(tenderId)));
  }, [tenderId]);

  const dismiss = useCallback(() => {
    window.sessionStorage.removeItem(storageKey(tenderId));
    setRunId(null);
  }, [tenderId]);

  function confirm() {
    setConfirming(false);
    start.mutate(
      { tender_ids: [tenderId], limit: 1, force, make_briefs: makeBriefs },
      {
        onSuccess: (run) => {
          window.sessionStorage.setItem(storageKey(tenderId), run.run_id);
          setRunId(run.run_id);
        },
        onError: (error) => toast.error(describeError(error)),
      },
    );
  }

  if (runId) {
    return <IngestProgress runId={runId} onDismiss={dismiss} />;
  }

  const dialog = (
    <ConfirmationDialog
      open={confirming}
      onOpenChange={setConfirming}
      title={actionLabel}
      description={
        makeBriefs
          ? `This downloads the documents, reads scanned pages with OCR, and asks the language model to write the brief. It takes ${costNote}. You can leave the page while it runs.`
          : `This downloads the documents, reads scanned pages with OCR and stores them so questions can be answered. It takes ${costNote}. No brief is written.`
      }
      confirmLabel="Start"
      onConfirm={confirm}
    />
  );

  if (compact) {
    return (
      <>
        <Button size="sm" variant={variant} disabled={start.isPending} onClick={() => setConfirming(true)}>
          {start.isPending ? "Starting..." : actionLabel}
        </Button>
        {dialog}
      </>
    );
  }

  return (
    <div className="rounded-lg border border-dashed border-border bg-muted/30 p-5">
      <div className="flex items-start gap-3">
        <Sparkles className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-medium">{title}</p>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          <Button className="mt-4" variant={variant} disabled={start.isPending} onClick={() => setConfirming(true)}>
            {start.isPending ? "Starting..." : actionLabel}
          </Button>
        </div>
      </div>

      {dialog}
    </div>
  );
}
