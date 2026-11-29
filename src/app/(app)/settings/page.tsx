"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, CircleAlert, Coins, Info, KeyRound, Server } from "lucide-react";
import { describeError, getHealth } from "@/lib/api-client";
import { useUiConfig } from "@/lib/hooks/use-tenders";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

const COSTS = [
  { action: "Asking a question", cost: "about 5 cents", note: "3 to 7 seconds. Search and the language model are used once." },
  { action: "Reading a tender's documents", cost: "a few cents", note: "Downloads, OCR for scanned pages, and embedding. About a minute." },
  { action: "Making a brief", cost: "about $0.8", note: "1 to 2 minutes. Measured on 9 real tenders, from $0.24 (a 10-page notice) to $1.27." },
  { action: "Collecting tenders, comparing, the calendar", cost: "nothing", note: "No language model is called." },
];

export default function SettingsPage() {
  const config = useUiConfig();
  const health = useQuery({ queryKey: ["settings-health"], queryFn: getHealth, retry: false, staleTime: 10_000 });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">How this UI reaches the bid-setu API, and what its actions cost.</p>
      </header>

      <section aria-label="API connection">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Server className="size-4" /> API connection
            </CardTitle>
            <CardDescription>The UI&apos;s server passes every call on to the bid-setu API and adds the key where it is needed.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="api-url">API address</Label>
              {config.isLoading ? (
                <Skeleton className="h-8 w-full" />
              ) : (
                <Input id="api-url" value={config.data?.apiUrl ?? "Unknown"} disabled readOnly />
              )}
              <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                <Info className="mt-0.5 size-3 shrink-0" />
                Set <code className="rounded bg-muted px-1">BID_SETU_API_URL</code> in <code className="rounded bg-muted px-1">.env.local</code>, then restart the UI.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2.5">
              <p className="flex items-center gap-2 text-sm font-medium">
                <KeyRound className="size-4 text-muted-foreground" /> API key
              </p>
              {config.isLoading ? (
                <Skeleton className="h-5 w-20" />
              ) : config.data?.keyConfigured ? (
                <Badge variant="default">
                  <CheckCircle2 /> Set
                </Badge>
              ) : (
                <Badge variant="destructive">
                  <CircleAlert /> Not set
                </Badge>
              )}
            </div>
            {config.data && !config.data.keyConfigured && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900">
                Questions, briefs, reading documents and the Collect and read page need the key. Copy the value of{" "}
                <code className="rounded bg-red-100 px-1">ADMIN_API_KEY</code> from the bid-setu <code className="rounded bg-red-100 px-1">.env</code> into{" "}
                <code className="rounded bg-red-100 px-1">BID_SETU_API_KEY</code> in this UI&apos;s <code className="rounded bg-red-100 px-1">.env.local</code>, then restart
                the UI. The key stays on the UI&apos;s server and is never sent to the browser.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2.5">
              <p className="text-sm font-medium">API status</p>
              {health.isLoading ? (
                <Skeleton className="h-5 w-24" />
              ) : health.isError ? (
                <Badge variant="destructive">{describeError(health.error)}</Badge>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Database {health.data?.database}. Version {health.data?.version}, {health.data?.environment}.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </section>

      <section aria-label="Costs">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Coins className="size-4" /> What actions cost
            </CardTitle>
            <CardDescription>Worked out from token counts at the model&apos;s price, not from a bill. Each action that spends asks first.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {COSTS.map((item) => (
                <li key={item.action} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{item.action}</p>
                    <p className="text-xs text-muted-foreground">{item.note}</p>
                  </div>
                  <p className="text-sm font-semibold whitespace-nowrap">{item.cost}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </section>

      <section aria-label="About">
        <Card>
          <CardHeader>
            <CardTitle>About</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">bid-setu</p>
            <p>
              Reads Indian road-tender documents, writes a brief, tracks every corrigendum, and answers questions with the page and the
              exact words behind each claim. A fact is shown only when its quote was found on the cited page.
            </p>
            <p>The brief is a reading aid, not the tender. Check the portal for the latest dates before you rely on them.</p>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
