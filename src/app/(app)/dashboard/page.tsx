"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { addDays, format } from "date-fns";
import { motion } from "framer-motion";
import { CalendarClock, FilePenLine, FileText, GitCompare, MessageSquare, RefreshCw, Timer, TrendingUp } from "lucide-react";
import { describeError } from "@/lib/api-client";
import { formatIst } from "@/lib/format";
import { useSources, useStats, useTenders } from "@/lib/hooks/use-tenders";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonCard } from "@/components/shared/skeleton-card";
import { ErrorState } from "@/components/shared/error-state";
import { TenderRow } from "@/components/tenders/tender-card";

function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (value === 0) return;
    const steps = 24;
    let step = 0;
    const timer = setInterval(() => {
      step += 1;
      setShown(step >= steps ? value : Math.round((value * step) / steps));
      if (step >= steps) clearInterval(timer);
    }, 35);
    return () => clearInterval(timer);
  }, [value]);

  return <>{value === 0 ? 0 : shown}</>;
}

function Kpi({
  title,
  value,
  href,
  icon: Icon,
  hint,
}: {
  title: string;
  value: number;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  hint: string;
}) {
  return (
    <Link href={href} className="rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
      <Card className="h-full transition-colors hover:bg-muted/50">
        <CardHeader className="flex flex-row items-center justify-between pb-0">
          <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
          <div className="flex size-7 items-center justify-center rounded-full bg-primary/10">
            <Icon className="size-3.5 text-primary" />
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-bold tabular-nums">
            <CountUp value={value} />
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
        </CardContent>
      </Card>
    </Link>
  );
}

const quickActions = [
  { title: "Ask about tenders", description: "Answers with page and quote", href: "/ask", icon: MessageSquare },
  { title: "Browse tenders", description: "Search and filter", href: "/tenders", icon: FileText },
  { title: "Compare two tenders", description: "Side by side", href: "/compare", icon: GitCompare },
  { title: "Collect and read", description: "Scrape, read, make briefs", href: "/admin", icon: RefreshCw },
];

export default function DashboardPage() {
  const stats = useStats();
  const closingSoon = useTenders({ status: "active", sort: "closing_soon", page_size: 5 });
  const changed = useTenders({ status: "active", has_corrigendum: true, sort: "latest_updated", page_size: 5 });
  const sources = useSources();

  const weekEnd = format(addDays(new Date(), 7), "yyyy-MM-dd");

  return (
    <div className="space-y-10">
      <header>
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Tender overview</h1>
        <p className="mt-1 text-muted-foreground">What is open, what closes soon and what changed.</p>
      </header>

      <section aria-label="Key numbers">
        {stats.isError ? (
          <ErrorState
            title="Could not load the numbers"
            description={describeError(stats.error)}
            onRetry={() => void stats.refetch()}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.isLoading || !stats.data ? (
              Array.from({ length: 4 }).map((_, index) => <SkeletonCard key={index} lines={2} />)
            ) : (
              <>
                <Kpi
                  title="Active tenders"
                  value={stats.data.active_tenders}
                  href="/tenders"
                  icon={TrendingUp}
                  hint={`${stats.data.expired_tenders} expired, ${stats.data.total_tenders} road tenders in all`}
                />
                <Kpi
                  title="Closing in 7 days"
                  value={stats.data.closing_within_7_days}
                  href={`/tenders?sort=closing_soon&closing_to=${weekEnd}`}
                  icon={Timer}
                  hint={`${stats.data.closing_today} close today`}
                />
                <Kpi
                  title="Updated today"
                  value={stats.data.updated_today}
                  href="/tenders?sort=latest_updated"
                  icon={CalendarClock}
                  hint="New or changed on the portal"
                />
                <Kpi
                  title="With a corrigendum"
                  value={stats.data.active_with_corrigendum}
                  href="/tenders?has_corrigendum=true"
                  icon={FilePenLine}
                  hint="Dates or terms were amended"
                />
              </>
            )}
          </div>
        )}
      </section>

      <section aria-label="Quick actions">
        <h2 className="mb-4 text-lg font-semibold">Quick actions</h2>
        <motion.div
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          initial="hidden"
          animate="visible"
          variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }}
        >
          {quickActions.map((action) => (
            <motion.div
              key={action.href}
              variants={{
                hidden: { opacity: 0, y: 12 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
              }}
            >
              <Link href={action.href} className="block h-full rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                <Card className="h-full cursor-pointer transition-colors hover:bg-muted/50">
                  <CardContent className="flex flex-col items-center gap-3 py-2 text-center">
                    <action.icon className="size-8 text-primary" />
                    <div>
                      <p className="font-medium">{action.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{action.description}</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </section>

      <div className="grid gap-8 xl:grid-cols-2">
        <section aria-label="Closing soon">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Closing soon</h2>
            <Link href="/tenders?sort=closing_soon" className="text-sm text-primary underline-offset-4 hover:underline">
              See all
            </Link>
          </div>
          <TenderList query={closingSoon} empty="No active tenders." />
        </section>

        <section aria-label="Recently changed">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Amended by a corrigendum</h2>
            <Link href="/tenders?has_corrigendum=true&sort=latest_updated" className="text-sm text-primary underline-offset-4 hover:underline">
              See all
            </Link>
          </div>
          <TenderList query={changed} empty="No tenders have a corrigendum." />
        </section>
      </div>

      <section aria-label="Portals">
        <h2 className="mb-4 text-lg font-semibold">Portals</h2>
        {sources.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : sources.isError ? (
          <p className="text-sm text-destructive">{describeError(sources.error)}</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {sources.data?.map((source) => (
              <Card key={source.source} size="sm">
                <CardContent className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium">{source.name}</p>
                    <Badge variant={source.enabled ? "default" : "secondary"}>{source.enabled ? "Live" : "Planned"}</Badge>
                  </div>
                  {source.last_run ? (
                    <p className="text-xs text-muted-foreground">
                      Last scrape {formatIst(source.last_run.finished_at ?? source.last_run.started_at)}: found{" "}
                      {source.last_run.tenders_found}, new {source.last_run.tenders_inserted}, changed{" "}
                      {source.last_run.tenders_updated}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">{source.enabled ? "Not scraped yet." : source.notes}</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function TenderList({ query, empty }: { query: ReturnType<typeof useTenders>; empty: string }) {
  if (query.isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-14 w-full rounded-lg" />
        ))}
      </div>
    );
  }
  if (query.isError) return <p className="text-sm text-destructive">{describeError(query.error)}</p>;
  const items = query.data?.items ?? [];
  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-6 text-center text-sm text-muted-foreground">{empty}</CardContent>
      </Card>
    );
  }
  return (
    <div className="space-y-3">
      {items.map((tender) => (
        <TenderRow key={tender.id} tender={tender} />
      ))}
    </div>
  );
}
