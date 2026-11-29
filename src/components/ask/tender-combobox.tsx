"use client";

import { useState } from "react";
import { Check, ChevronsUpDown, Loader2, X } from "lucide-react";
import { useTenderSearch } from "@/lib/hooks/use-tender-search";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface TenderComboboxProps {
  label: string;
  value: string | null;
  /** The chosen tender's title, to show on the button. */
  valueTitle?: string | null;
  onChange: (id: string | null) => void;
  /** A tender that cannot be chosen (the one picked on the other side). */
  excludeId?: string | null;
}

/** Search for one tender by title, id or place and choose it. */
export function TenderCombobox({ label, value, valueTitle, onChange, excludeId }: TenderComboboxProps) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const { items, isLoading } = useTenderSearch(term, open);
  const options = items.filter((tender) => tender.id !== excludeId);

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button variant="outline" role="combobox" aria-expanded={open} aria-label={`Choose the ${label.toLowerCase()}`} className="h-10 w-full justify-between px-3 font-normal" />
          }
        >
          <span className="flex-1 truncate text-left">
            {value ? (
              <span className="text-foreground">{valueTitle ?? value}</span>
            ) : (
              <span className="text-muted-foreground">Search tenders...</span>
            )}
          </span>
          <span className="flex shrink-0 items-center gap-1">
            {value && (
              <span
                role="button"
                tabIndex={0}
                aria-label="Clear the choice"
                onClick={(event) => {
                  event.stopPropagation();
                  onChange(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.stopPropagation();
                    onChange(null);
                  }
                }}
                className="rounded-sm p-0.5 transition-colors hover:bg-muted"
              >
                <X className="size-3.5 text-muted-foreground" />
              </span>
            )}
            <ChevronsUpDown className="size-4 text-muted-foreground opacity-50" />
          </span>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[var(--anchor-width)] p-0">
          <Command shouldFilter={false}>
            <CommandInput placeholder="Type to search tenders..." value={term} onValueChange={setTerm} />
            <CommandList>
              {isLoading && (
                <div className="flex items-center justify-center py-6 text-sm text-muted-foreground">
                  <Loader2 className="mr-2 size-4 animate-spin" /> Searching...
                </div>
              )}
              {!isLoading && options.length === 0 && <CommandEmpty>No tenders found.</CommandEmpty>}
              {options.length > 0 && (
                <CommandGroup>
                  {options.map((tender) => (
                    <CommandItem
                      key={tender.id}
                      value={tender.id}
                      onSelect={() => {
                        onChange(tender.id);
                        setOpen(false);
                        setTerm("");
                      }}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm">{tender.title}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {tender.portal_tender_id ?? tender.id} · {tender.location_display}
                        </p>
                      </div>
                      <Check className={cn("size-4 shrink-0", value === tender.id ? "opacity-100" : "opacity-0")} />
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
