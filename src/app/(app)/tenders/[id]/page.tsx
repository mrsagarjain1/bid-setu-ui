"use client";

import { Suspense, use } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  CalendarClock,
  CalendarPlus,
  ExternalLink,
  FileText,
  GitPullRequestArrow,
  ListChecks,
  MessageSquare,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { ApiClientError, calendarUrl, describeError } from "@/lib/api-client";
import { formatIst } from "@/lib/format";
import { useTender } from "@/lib/hooks/use-tenders";
import type { TenderDetail } from "@/lib/api-types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { ButtonLink } from "@/components/shared/button-link";
import { ErrorState } from "@/components/shared/error-state";
import { SkeletonCard } from "@/components/shared/skeleton-card";
import { BriefTab } from "@/components/brief/brief-tab";
import { DocumentsTab } from "@/components/brief/documents-tab";
import { FactsTab } from "@/components/brief/facts-tab";
import { TimelineTab } from "@/components/brief/timeline-tab";
import { ChatPanel } from "@/components/ask/chat-panel";
import { ClosingBadge } from "@/components/tenders/closing-badge";

type TabKey = "brief" | "timeline" | "documents" | "facts" | "ask";

const TABS: { value: TabKey; label: string; icon: LucideIcon }[] = [
  { value: "brief", label: "Brief", icon: Sparkles },
  { value: "timeline", label: "Dates", icon: CalendarClock },
  { value: "documents", label: "Documents", icon: FileText },
  { value: "facts", label: "Facts and sources", icon: ListChecks },
  { value: "ask", label: "Ask", icon: MessageSquare },
];

const ASK_SUGGESTIONS = [
  "What is the bid security amount?",
  "What is the completion period and the maintenance period?",
  "Is a joint venture allowed, and what shares must the members hold?",
  "What net worth and turnover must the bidder have?",
  "What did the corrigenda change?",
];

function Stat({ label, value, note }: { label: string; value: string; note?: string | null }) {
  return (
    <div className="rounded-lg border border-border px-3 py-2">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold">{value}</p>
      {note && <p className="text-[11px] text-muted-foreground">{note}</p>}
    </div>
  );
}

function TenderHeader({ tender }: { tender: TenderDetail }) {
  const closes = tender.closing_at ? formatIst(tender.closing_at) : "Not stated";
  // The portal's first listing can differ from the current date only by a time of day, which says nothing.
  const listedOn = tender.original_closing_at ? formatIst(tender.original_closing_at, false) : null;
  const original =
    listedOn && tender.closing_at && listedOn !== formatIst(tender.closing_at, false)
      ? `Portal first listed ${listedOn}`
      : null;

  return (
    <header className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <ClosingBadge days={tender.days_left} status={tender.status} />
        <Badge variant={tender.status === "active" ? "default" : "secondary"} className="capitalize">
          {tender.status}
        </Badge>
        {tender.changed && (
          <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800" title={tender.change_note ?? undefined}>
            <GitPullRequestArrow aria-hidden="true" />
            {tender.change_note ?? "Changed"}
          </Badge>
        )}
        {tender.subcategories.map((tag) => (
          <Badge key={tag.slug} variant="secondary" className="font-normal">
            {tag.label}
          </Badge>
        ))}
      </div>

      <div>
        <h1 className="text-2xl leading-snug font-bold tracking-tight">{tender.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {tender.organization} · {tender.location_display} · {tender.portal_tender_id ?? tender.id}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat
          label="Estimated value"
          value={tender.estimated_value_display}
          note={tender.amounts_from_documents ? "Read from the documents" : null}
        />
        <Stat label="Bid security" value={tender.emd_display} />
        <Stat label="RFP fee" value={tender.document_fee_display} />
        <Stat label="Bid due" value={closes} note={original} />
        <Stat
          label="Pre-bid meeting"
          value={tender.pre_bid_meeting_at ? formatIst(tender.pre_bid_meeting_at) : "Not stated"}
        />
        <Stat label="Published" value={tender.published_at ? formatIst(tender.published_at, false) : "Not stated"} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ButtonLink href={tender.source_url} external variant="outline" size="sm">
          <ExternalLink className="mr-1.5 size-3.5" />
          Open on the portal
        </ButtonLink>
        {tender.closing_at && (
          <ButtonLink href={calendarUrl(tender.id)} download variant="outline" size="sm">
            <CalendarPlus className="mr-1.5 size-3.5" />
            Add deadlines to calendar
          </ButtonLink>
        )}
      </div>
    </header>
  );
}

function TenderView({ id }: { id: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: tender, isLoading, isError, error, refetch } = useTender(id);

  const requested = searchParams.get("tab");
  const tab: TabKey = TABS.some((item) => item.value === requested) ? (requested as TabKey) : "brief";
  const selectTab = (value: TabKey) => router.replace(`${pathname}?tab=${value}`, { scroll: false });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-8 w-3/4" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-16" />
          ))}
        </div>
        <SkeletonCard lines={8} />
      </div>
    );
  }

  if (isError || !tender) {
    const notFound = error instanceof ApiClientError && error.status === 404;
    return (
      <ErrorState
        title={notFound ? "Tender not found" : "Could not load the tender"}
        description={notFound ? "It may have been removed, or the address is wrong." : describeError(error)}
        onRetry={notFound ? undefined : () => void refetch()}
        backLink={{ label: "Back to tenders", href: "/tenders" }}
      />
    );
  }

  return (
    <article className="mx-auto max-w-5xl space-y-6">
      <Breadcrumbs items={[{ label: "Tenders", href: "/tenders" }, { label: tender.title }]} />
      <TenderHeader tender={tender} />

      <div className="sticky top-0 z-10 -mx-4 border-b border-border bg-background/95 px-4 backdrop-blur-sm md:-mx-6 md:px-6">
        <div className="flex gap-1 overflow-x-auto" role="tablist" aria-label="Tender sections">
          {TABS.map((item) => {
            const active = tab === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectTab(item.value)}
                className={cn(
                  "-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  active ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                <item.icon className="size-4" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div role="tabpanel" aria-label={TABS.find((item) => item.value === tab)?.label}>
        {tab === "brief" && <BriefTab tender={tender} />}
        {tab === "timeline" && <TimelineTab tender={tender} />}
        {tab === "documents" && <DocumentsTab tender={tender} />}
        {tab === "facts" && <FactsTab tender={tender} />}
        {tab === "ask" && (
          <div className="h-[72vh] min-h-[28rem] rounded-xl border border-border">
            <ChatPanel
              tenderIds={[tender.id]}
              scopeLabel="this tender"
              suggestions={ASK_SUGGESTIONS}
              emptyTitle="Ask about this tender"
              emptyText="The answer comes only from this tender's documents. Each claim shows its page and quote, and a question the documents cannot answer is refused."
            />
          </div>
        )}
      </div>
    </article>
  );
}

export default function TenderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense fallback={<SkeletonCard lines={8} />}>
      <TenderView id={id} />
    </Suspense>
  );
}
