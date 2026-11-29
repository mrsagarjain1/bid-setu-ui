"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { MessageSquare, Sparkles } from "lucide-react";
import { ApiClientError, describeError } from "@/lib/api-client";
import { useAsk } from "@/lib/hooks/use-actions";
import type { AskAnswer } from "@/lib/api-types";
import { Skeleton } from "@/components/ui/skeleton";
import { AnswerView } from "@/components/ask/answer-view";
import { ChatInput } from "@/components/ask/chat-input";

interface Entry {
  id: string;
  question: string;
  scopeLabel: string;
  status: "loading" | "done" | "error";
  answer?: AskAnswer;
  error?: { code: string; message: string };
  seconds?: number;
}

interface ChatPanelProps {
  /** Ids of the tenders the questions are about. Empty means every tender whose documents were read. */
  tenderIds: string[];
  scopeLabel: string;
  suggestions: string[];
  emptyTitle: string;
  emptyText: string;
}

function ErrorBox({ error }: { error: { code: string; message: string } }) {
  const needsKey = error.code === "key_not_configured" || error.code === "unauthorized";
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
      <p className="font-medium">
        {needsKey ? "The UI has no API key" : error.code === "llm_not_configured" ? "The language model is switched off" : "The question could not be answered"}
      </p>
      <p className="mt-1">{error.message}</p>
      {needsKey && (
        <p className="mt-2">
          <Link href="/settings" className="font-medium underline underline-offset-2">
            Open Settings
          </Link>{" "}
          to see how to set it.
        </p>
      )}
    </div>
  );
}

/** A conversation where each question is answered on its own, with the quote behind every claim. */
export function ChatPanel({ tenderIds, scopeLabel, suggestions, emptyTitle, emptyText }: ChatPanelProps) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const ask = useAsk();

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [entries]);

  const submit = useCallback(
    (question: string) => {
      const id = crypto.randomUUID();
      const startedAt = performance.now();
      const update = (patch: Partial<Entry>) =>
        setEntries((previous) => previous.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)));

      setEntries((previous) => [...previous, { id, question, scopeLabel, status: "loading" }]);
      ask.mutate(
        { question, tenderIds },
        {
          onSuccess: (answer) => update({ status: "done", answer, seconds: (performance.now() - startedAt) / 1000 }),
          onError: (error) =>
            update({
              status: "error",
              error: {
                code: error instanceof ApiClientError ? error.code : "error",
                message: describeError(error),
              },
            }),
        },
      );
    },
    [ask, scopeLabel, tenderIds],
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto" role="log" aria-label="Questions and answers" aria-live="polite">
        <div className="mx-auto max-w-3xl px-1 py-4 sm:px-4">
          {entries.length === 0 ? (
            <div className="flex min-h-[40vh] flex-col items-center justify-center text-center">
              <div className="relative mb-6">
                <div className="flex size-16 items-center justify-center rounded-2xl bg-primary/10">
                  <MessageSquare className="size-8 text-primary" />
                </div>
                <div className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-primary/20">
                  <Sparkles className="size-3 text-primary" />
                </div>
              </div>
              <h2 className="mb-2 text-xl font-semibold">{emptyTitle}</h2>
              <p className="mb-6 max-w-md text-sm text-muted-foreground">{emptyText}</p>
              <motion.div
                className="flex flex-wrap items-center justify-center gap-2"
                initial="hidden"
                animate="visible"
                variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.08, delayChildren: 0.2 } } }}
              >
                {suggestions.map((suggestion) => (
                  <motion.div
                    key={suggestion}
                    variants={{ hidden: { opacity: 0, y: 8 }, visible: { opacity: 1, y: 0 } }}
                  >
                    <button
                      type="button"
                      onClick={() => submit(suggestion)}
                      disabled={ask.isPending}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
                    >
                      <Sparkles className="size-3" />
                      {suggestion}
                    </button>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          ) : (
            <div className="space-y-8">
              {entries.map((entry) => (
                <div key={entry.id} className="space-y-3">
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-sm leading-relaxed text-primary-foreground">
                      {entry.question}
                    </div>
                  </motion.div>
                  <p className="text-right text-[11px] text-muted-foreground">Asked about: {entry.scopeLabel}</p>

                  {entry.status === "loading" && (
                    <div className="space-y-2.5" role="status" aria-label="Looking for the answer">
                      <div className="flex items-center gap-1.5">
                        <span className="size-2 animate-bounce rounded-full bg-muted-foreground/50 [animation-delay:0ms]" />
                        <span className="size-2 animate-bounce rounded-full bg-muted-foreground/50 [animation-delay:150ms]" />
                        <span className="size-2 animate-bounce rounded-full bg-muted-foreground/50 [animation-delay:300ms]" />
                        <span className="ml-2 text-xs text-muted-foreground">Reading the documents...</span>
                      </div>
                      <Skeleton className="h-4 w-72 max-w-full" />
                      <Skeleton className="h-4 w-56 max-w-full" />
                    </div>
                  )}
                  {entry.status === "error" && entry.error && <ErrorBox error={entry.error} />}
                  {entry.status === "done" && entry.answer && <AnswerView answer={entry.answer} seconds={entry.seconds} />}
                </div>
              ))}
              <div ref={endRef} />
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-border bg-background/80 backdrop-blur-xl">
        <div className="mx-auto max-w-3xl px-1 py-3 sm:px-4">
          <ChatInput
            onSubmit={submit}
            isLoading={ask.isPending}
            placeholder={`Ask about ${scopeLabel.toLowerCase()}...`}
          />
        </div>
      </div>
    </div>
  );
}
