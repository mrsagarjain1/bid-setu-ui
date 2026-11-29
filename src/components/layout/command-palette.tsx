"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import { getTenders } from "@/lib/api-client";
import { navItems } from "@/lib/nav";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

function useDebounced<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

/** Ctrl+K (or Cmd+K): jump to a page, or type to find a tender by title, id or place. */
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const router = useRouter();
  const search = useDebounced(text.trim(), 250);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((previous) => !previous);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const { data, isFetching } = useQuery({
    queryKey: ["command-palette", search],
    queryFn: ({ signal }) => getTenders({ q: search, status: "all", page_size: 6, sort: "closing_soon" }, signal),
    enabled: open && search.length >= 2,
    staleTime: 30_000,
    retry: false,
  });

  const go = useCallback(
    (href: string) => {
      router.push(href);
      setOpen(false);
      setText("");
    },
    [router],
  );

  const pages = navItems.filter((page) => page.label.toLowerCase().includes(text.trim().toLowerCase()));
  const tenders = search.length >= 2 ? (data?.items ?? []) : [];

  return (
    <CommandDialog open={open} onOpenChange={setOpen} title="Search bid-setu" description="Go to a page or find a tender.">
      {/* The tender list comes from the API, so cmdk must not filter it again. */}
      <Command shouldFilter={false} className="rounded-lg">
        <CommandInput placeholder="Go to a page or search tenders..." value={text} onValueChange={setText} />
        <CommandList>
          {pages.length === 0 && tenders.length === 0 && !isFetching && (
            <CommandEmpty>No results found.</CommandEmpty>
          )}
          {pages.length > 0 && (
            <CommandGroup heading="Pages">
              {pages.map((page) => (
                <CommandItem key={page.href} value={`page-${page.href}`} onSelect={() => go(page.href)}>
                  <page.icon className="mr-2 size-4 text-muted-foreground" />
                  {page.label}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {tenders.length > 0 && (
            <CommandGroup heading="Tenders">
              {tenders.map((tender) => (
                <CommandItem key={tender.id} value={`tender-${tender.id}`} onSelect={() => go(`/tenders/${tender.id}`)}>
                  <FileText className="mr-2 size-4 text-muted-foreground" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{tender.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {tender.portal_tender_id ?? tender.id} · {tender.location_display}
                    </span>
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {isFetching && search.length >= 2 && (
            <div className="px-3 py-2 text-xs text-muted-foreground">Searching tenders...</div>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
