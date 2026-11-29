"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { GitCompare, Info } from "lucide-react";
import { describeError } from "@/lib/api-client";
import { buildComparison, type CompareCell, type CompareRow, type CompareSide } from "@/lib/compare";
import { useTender, useTenderBrief } from "@/lib/hooks/use-tenders";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TenderCombobox } from "@/components/ask/tender-combobox";
import { EmptyState } from "@/components/shared/empty-state";

const SECTIONS: CompareRow["section"][] = ["Money", "Time", "Dates", "Who can bid", "Documents"];

function useSide(id: string | null) {
  // Hooks cannot be skipped, so with nothing chosen the queries are switched off instead.
  const tender = useTender(id ?? "", id !== null);
  const brief = useTenderBrief(id ?? "", "full", id !== null);
  return { id, tender: id ? tender : null, brief: id ? brief : null };
}

function Cell({ cell, differs }: { cell: CompareCell; differs: boolean }) {
  return (
    <td className={cn("px-4 py-2.5 align-top text-sm", differs && "bg-amber-50")}>
      {cell.lines.map((line, index) => (
        <p key={index} className={cn(index > 0 && "mt-1")}>
          {line}
        </p>
      ))}
      {cell.note && <p className="mt-0.5 text-xs text-muted-foreground">{cell.note}</p>}
    </td>
  );
}

function CompareView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const a = params.get("a");
  const b = params.get("b");

  const setSide = (key: "a" | "b", id: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (id) next.set(key, id);
    else next.delete(key);
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const left = useSide(a);
  const right = useSide(b);

  const ready = (side: ReturnType<typeof useSide>): CompareSide | null =>
    side.tender?.data ? { tender: side.tender.data, brief: side.brief?.data ?? null } : null;
  const leftSide = ready(left);
  const rightSide = ready(right);
  const rows = leftSide && rightSide ? buildComparison(leftSide, rightSide) : [];

  const loading = Boolean((a && left.tender?.isLoading) || (b && right.tender?.isLoading));
  const failed = left.tender?.isError ? left.tender.error : right.tender?.isError ? right.tender.error : null;
  const missingBrief = [leftSide, rightSide].some((side) => side && (!side.brief || side.brief.status === "not_ready"));

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Compare tenders</h1>
        <p className="mt-1 text-muted-foreground">
          Two tenders side by side. Differences are shaded. Figures come from the stored briefs, so nothing here costs anything.
        </p>
      </header>

      <section aria-label="Choose tenders" className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <TenderCombobox label="First tender" value={a} valueTitle={left.tender?.data?.title} onChange={(id) => setSide("a", id)} excludeId={b} />
        <TenderCombobox label="Second tender" value={b} valueTitle={right.tender?.data?.title} onChange={(id) => setSide("b", id)} excludeId={a} />
      </section>

      {failed ? (
        <p className="text-sm text-destructive">{describeError(failed)}</p>
      ) : !a || !b ? (
        <EmptyState
          icon={<GitCompare className="size-12" />}
          title="Choose two tenders"
          description="Pick a tender on each side to see their money, periods, dates and eligibility together."
        />
      ) : loading || !leftSide || !rightSide ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <>
          {missingBrief && (
            <p className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-950">
              <Info className="mt-0.5 size-4 shrink-0 text-sky-600" />
              <span>
                A tender without a brief shows only what the portal lists. Open it and make its brief to fill in the figures, the
                periods and who can bid.
              </span>
            </p>
          )}

          <Card className="overflow-hidden p-0">
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[40rem] border-collapse text-left">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="w-44 px-4 py-3 text-xs font-medium text-muted-foreground" />
                    {[leftSide, rightSide].map((side) => (
                      <th key={side.tender.id} className="px-4 py-3 align-top">
                        <Link
                          href={`/tenders/${side.tender.id}`}
                          className="line-clamp-3 text-sm font-semibold text-primary underline-offset-4 hover:underline"
                        >
                          {side.tender.title}
                        </Link>
                        <p className="mt-1 text-xs font-normal text-muted-foreground">{side.tender.location_display}</p>
                        <Badge variant={side.brief && side.brief.status !== "not_ready" ? "default" : "secondary"} className="mt-1.5">
                          {side.brief && side.brief.status !== "not_ready" ? "Brief made" : "No brief yet"}
                        </Badge>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {SECTIONS.map((section) => {
                    const inSection = rows.filter((row) => row.section === section);
                    if (inSection.length === 0) return null;
                    return [
                      <tr key={`h-${section}`} className="border-t border-border bg-muted/30">
                        <th colSpan={3} className="px-4 py-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                          {section}
                        </th>
                      </tr>,
                      ...inSection.map((row) => (
                        <tr key={`${section}-${row.label}`} className="border-t border-border">
                          <th scope="row" className="px-4 py-2.5 align-top text-sm font-medium">
                            {row.label}
                          </th>
                          <Cell cell={row.left} differs={row.differs} />
                          <Cell cell={row.right} differs={row.differs} />
                        </tr>
                      )),
                    ];
                  })}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <CompareView />
    </Suspense>
  );
}
