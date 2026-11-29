"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ChatInputProps {
  onSubmit: (question: string) => void;
  isLoading: boolean;
  placeholder?: string;
  /** The longest question the API accepts. */
  maxLength?: number;
  autoFocus?: boolean;
}

export function ChatInput({
  onSubmit,
  isLoading,
  placeholder = "Ask a question about the tender documents...",
  maxLength = 1000,
  autoFocus = true,
}: ChatInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (autoFocus) textareaRef.current?.focus();
  }, [autoFocus]);

  const trimmed = value.trim();
  const disabled = isLoading || trimmed.length === 0;

  const submit = useCallback(() => {
    if (disabled) return;
    onSubmit(trimmed);
    setValue("");
  }, [disabled, onSubmit, trimmed]);

  return (
    <div className="w-full">
      <div
        className={cn(
          "relative flex items-end gap-2 rounded-xl border border-border bg-background p-3 shadow-sm transition-all",
          "focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30",
          isLoading && "opacity-70",
        )}
      >
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(event) => event.target.value.length <= maxLength && setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
          disabled={isLoading}
          placeholder={placeholder}
          maxLength={maxLength}
          rows={1}
          aria-label="Your question"
          className="max-h-[160px] min-h-[40px] flex-1 resize-none bg-transparent py-2 text-sm leading-relaxed outline-none field-sizing-content placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
        />
        <Button size="icon" onClick={submit} disabled={disabled} aria-label="Send question" className="shrink-0 rounded-lg">
          {isLoading ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        </Button>
      </div>
      <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-muted-foreground">
        <span>Enter to send, Shift+Enter for a new line. Each question costs about 5 cents.</span>
        <span className={cn("tabular-nums", value.length > maxLength * 0.9 && "text-amber-600")}>
          {value.length} / {maxLength}
        </span>
      </div>
    </div>
  );
}
