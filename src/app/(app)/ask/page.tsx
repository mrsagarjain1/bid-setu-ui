"use client";

import { useState } from "react";
import { ChatPanel } from "@/components/ask/chat-panel";
import { ScopePicker, type ScopeItem } from "@/components/ask/scope-picker";

const SUGGESTIONS = [
  "What is the bid security amount in each tender?",
  "Which tenders allow a joint venture, and what share must the lead member hold?",
  "What is the completion period and the maintenance period?",
  "Did any corrigendum change the bid due date?",
];

export default function AskPage() {
  const [scope, setScope] = useState<ScopeItem[]>([]);

  const scopeLabel =
    scope.length === 0 ? "All tenders" : scope.length === 1 ? scope[0].title : `${scope.length} tenders`;

  return (
    <div className="flex h-[calc(100dvh-8rem)] flex-col gap-4 md:h-[calc(100dvh-3rem)]">
      <header className="space-y-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Ask the tenders</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Every claim in an answer comes with the page and the exact words it was taken from. Click a number to open that
            page.
          </p>
        </div>
        <ScopePicker value={scope} onChange={setScope} />
        {scope.length === 0 && (
          <p className="text-xs text-muted-foreground">
            A question across all tenders only covers tenders whose documents were read. Open a tender&apos;s Documents tab
            to see whether it was.
          </p>
        )}
      </header>

      <div className="min-h-0 flex-1 rounded-xl border border-border">
        {/* A new conversation starts when the scope changes, so an answer is never shown under the wrong tenders. */}
        <ChatPanel
          key={scope.map((item) => item.id).join(",") || "all"}
          tenderIds={scope.map((item) => item.id)}
          scopeLabel={scopeLabel}
          suggestions={SUGGESTIONS}
          emptyTitle="Ask about tender documents"
          emptyText="Ask about money, dates, eligibility or terms. The answer says where it found each fact, and says so when it cannot find one."
        />
      </div>
    </div>
  );
}
