import Link from "next/link";
import { FileText, GitPullRequestArrow, Sparkles } from "lucide-react";
import type { TenderCard } from "@/lib/api-types";
import { firstLines } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ClosingBadge } from "@/components/tenders/closing-badge";

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="truncate text-sm font-medium" title={hint ? `${value} (${hint})` : value}>
        {value}
      </p>
    </div>
  );
}

/** A tender in a list: what it is, what it is worth, when it closes, and the start of its brief. */
export function TenderCardView({ tender }: { tender: TenderCard }) {
  // The first of the five brief lines repeats the title, so the preview starts at the second.
  const preview = firstLines(tender.ai_summary, 3).slice(1);

  return (
    <Link
      href={`/tenders/${tender.id}`}
      className="block h-full rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <Card
        className={cn(
          "h-full cursor-pointer transition-all duration-200",
          "hover:-translate-y-0.5 hover:shadow-[0_4px_20px_-4px] hover:shadow-primary/15",
          tender.status === "expired" && "opacity-75",
        )}
      >
        <CardHeader className="gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <ClosingBadge days={tender.days_left} status={tender.status} />
            {tender.changed && (
              <Badge
                variant="outline"
                className="border-amber-300 bg-amber-50 text-amber-800"
                title={tender.change_note ?? "Changed"}
              >
                <GitPullRequestArrow aria-hidden="true" />
                Changed
              </Badge>
            )}
          </div>
          <h3 className="line-clamp-2 text-base leading-snug font-semibold" title={tender.title}>
            {tender.title}
          </h3>
          <p className="truncate text-xs text-muted-foreground">
            {tender.organization} · {tender.location_display}
          </p>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col gap-3">
          {tender.subcategories.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tender.subcategories.slice(0, 2).map((tag) => (
                <Badge key={tag.slug} variant="secondary" className="font-normal">
                  {tag.label}
                </Badge>
              ))}
            </div>
          )}

          <div className="grid grid-cols-3 gap-3 rounded-lg bg-muted/50 px-3 py-2">
            <Metric
              label="Value"
              value={tender.estimated_value_display}
              hint={tender.amounts_from_documents ? "read from the documents" : undefined}
            />
            <Metric label="Bid security" value={tender.emd_display} />
            <Metric label="Closes" value={tender.closing_at_ist ? tender.closing_at_ist.split(" ")[0] : "Not stated"} />
          </div>

          {preview.length > 0 ? (
            <div className="space-y-1 text-xs text-muted-foreground">
              {preview.map((line) => (
                <p key={line} className="line-clamp-2">
                  {line}
                </p>
              ))}
            </div>
          ) : (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground/80 italic">
              <Sparkles className="size-3" aria-hidden="true" />
              Brief not made yet
            </p>
          )}

          <div className="mt-auto flex items-center justify-between pt-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <FileText className="size-3.5" aria-hidden="true" />
              {tender.document_count} {tender.document_count === 1 ? "document" : "documents"}
            </span>
            <span className="truncate pl-3">{tender.portal_tender_id ?? tender.id}</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

/** A compact line for dashboard lists. */
export function TenderRow({ tender }: { tender: TenderCard }) {
  return (
    <Link
      href={`/tenders/${tender.id}`}
      className="block rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <Card className="cursor-pointer transition-colors hover:bg-muted/50">
        <CardContent className="flex items-center justify-between gap-4 py-0.5">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium" title={tender.title}>
              {tender.title}
            </p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {tender.location_display} · {tender.estimated_value_display}
              {tender.change_note ? ` · ${tender.change_note}` : ""}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {tender.changed && (
              <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
                Changed
              </Badge>
            )}
            <ClosingBadge days={tender.days_left} status={tender.status} />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
