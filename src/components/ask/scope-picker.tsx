"use client";

import { useState } from "react";
import { Check, ChevronsUpDown, Loader2, X } from "lucide-react";
import { useTenderSearch } from "@/lib/hooks/use-tender-search";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export interface ScopeItem {
  id: string;
  title: string;
}

interface ScopePickerProps {
  value: ScopeItem[];
  onChange: (items: ScopeItem[]) => void;
}

/** Choose which tenders a question is about. Nothing chosen means every tender whose documents were read. */
export function ScopePicker({ value, onChange }: ScopePickerProps) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const { items, isLoading } = useTenderSearch(term, open);

  const selected = new Set(value.map((item) => item.id));
  const toggle = (item: ScopeItem) =>
    onChange(selected.has(item.id) ? value.filter((current) => current.id !== item.id) : [...value, item]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-muted-foreground">Ask about</span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button variant="outline" role="combobox" aria-expanded={open} aria-label="Choose tenders" className="h-9 min-w-48 justify-between font-normal" />
          }
        >
          <span className="truncate">{value.length === 0 ? "All tenders" : `${value.length} ${value.length === 1 ? "tender" : "tenders"}`}</span>
          <ChevronsUpDown className="size-4 opacity-50" />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[min(32rem,90vw)] p-0">
          <Command shouldFilter={false}>
            <CommandInput placeholder="Search tenders by title, id or place..." value={term} onValueChange={setTerm} />
            <CommandList>
              <CommandGroup>
                <CommandItem value="all-tenders" onSelect={() => onChange([])}>
                  <span className="flex-1 text-sm font-medium">All tenders</span>
                  <Check className={cn("size-4", value.length === 0 ? "opacity-100" : "opacity-0")} />
                </CommandItem>
              </CommandGroup>
              {isLoading && (
                <div className="flex items-center justify-center py-4 text-sm text-muted-foreground">
                  <Loader2 className="mr-2 size-4 animate-spin" /> Searching...
                </div>
              )}
              {!isLoading && items.length === 0 && <CommandEmpty>No tenders found.</CommandEmpty>}
              {items.length > 0 && (
                <CommandGroup heading="Tenders">
                  {items.map((tender) => (
                    <CommandItem
                      key={tender.id}
                      value={tender.id}
                      onSelect={() => toggle({ id: tender.id, title: tender.title })}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm">{tender.title}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {tender.portal_tender_id ?? tender.id} · {tender.location_display}
                        </p>
                      </div>
                      <Check className={cn("size-4 shrink-0", selected.has(tender.id) ? "opacity-100" : "opacity-0")} />
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {value.map((item) => (
        <span
          key={item.id}
          className="inline-flex max-w-64 items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
        >
          <span className="truncate" title={item.title}>
            {item.title}
          </span>
          <button
            type="button"
            onClick={() => toggle(item)}
            aria-label={`Remove ${item.title}`}
            className="shrink-0 rounded-full p-0.5 hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <X className="size-3" />
          </button>
        </span>
      ))}
    </div>
  );
}
