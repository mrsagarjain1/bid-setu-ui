"use client";

import { Search, X } from "lucide-react";
import { useFilters } from "@/lib/hooks/use-tenders";
import { useDebouncedField } from "@/lib/hooks/use-debounced-field";
import {
  SORT_LABELS,
  activeFilterCount,
  type SortKey,
  type StatusFilter,
  type TenderFilterState,
} from "@/lib/tender-filters";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface TenderFiltersBarProps {
  filters: TenderFilterState;
  onChange: (patch: Partial<TenderFilterState>) => void;
  onClear: () => void;
}

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "expired", label: "Expired" },
  { value: "all", label: "All" },
];

function FilterPill({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
      {label}
      <button
        type="button"
        onClick={onRemove}
        className="rounded-full p-0.5 hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        aria-label={`Remove filter: ${label}`}
      >
        <X className="size-3" />
      </button>
    </span>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <span className="mb-1 block text-[11px] font-medium text-muted-foreground">{children}</span>;
}

export function TenderFiltersBar({ filters, onChange, onClear }: TenderFiltersBarProps) {
  const { data: facets } = useFilters();

  const [search, setSearch] = useDebouncedField(filters.q, (q) => onChange({ q }));
  const [valueMin, setValueMin] = useDebouncedField(filters.valueMin, (valueMin) => onChange({ valueMin }));
  const [valueMax, setValueMax] = useDebouncedField(filters.valueMax, (valueMax) => onChange({ valueMax }));

  const count = activeFilterCount(filters);
  const subcategoryLabel = facets?.subcategories.find((tag) => tag.slug === filters.subcategory)?.label;

  // The select shows the label of the chosen value before its list is opened, so it needs this map.
  const subcategoryItems = Object.fromEntries((facets?.subcategories ?? []).map((tag) => [tag.slug, tag.label]));
  const sourceItems = Object.fromEntries((facets?.sources ?? []).map((option) => [option.value, option.value.toUpperCase()]));

  return (
    <div className="space-y-3" role="search" aria-label="Filter tenders">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <InputGroup className="w-full lg:max-w-sm">
          <InputGroupAddon align="inline-start">
            <Search className="size-4 text-muted-foreground" />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Search title, tender id, place or brief text..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search tenders"
          />
        </InputGroup>

        <div className="flex items-center gap-1 rounded-lg border border-input p-0.5" role="group" aria-label="Status">
          {STATUS_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={filters.status === option.value}
              onClick={() => onChange({ status: option.value })}
              className={cn(
                "rounded-md px-3 py-1 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                filters.status === option.value
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        <Select
          value={filters.sort}
          items={SORT_LABELS}
          onValueChange={(value) => value && onChange({ sort: value as SortKey })}
        >
          <SelectTrigger className="w-full lg:ml-auto lg:w-48" aria-label="Sort tenders">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
              <SelectItem key={key} value={key}>
                {SORT_LABELS[key]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        <div>
          <FieldLabel>State</FieldLabel>
          <Select value={filters.state || null} onValueChange={(value) => onChange({ state: value ?? "" })}>
            <SelectTrigger className="w-full" aria-label="Filter by state">
              <SelectValue placeholder="All states" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>All states</SelectItem>
              {facets?.states.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.value} ({option.count})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <FieldLabel>Type of work</FieldLabel>
          <Select
            value={filters.subcategory || null}
            items={subcategoryItems}
            onValueChange={(value) => onChange({ subcategory: value ?? "" })}
          >
            <SelectTrigger className="w-full" aria-label="Filter by type of work">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>All types</SelectItem>
              {facets?.subcategories.map((tag) => (
                <SelectItem key={tag.slug} value={tag.slug}>
                  {tag.label} ({tag.count})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <FieldLabel>Portal</FieldLabel>
          <Select
            value={filters.source || null}
            items={sourceItems}
            onValueChange={(value) => onChange({ source: value ?? "" })}
          >
            <SelectTrigger className="w-full" aria-label="Filter by portal">
              <SelectValue placeholder="All portals" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>All portals</SelectItem>
              {facets?.sources.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.value.toUpperCase()} ({option.count})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <FieldLabel>Value from (₹ crore)</FieldLabel>
          <Input
            inputMode="decimal"
            placeholder="e.g. 100"
            value={valueMin}
            onChange={(event) => setValueMin(event.target.value)}
            aria-label="Minimum value in crore rupees"
          />
        </div>

        <div>
          <FieldLabel>Value up to (₹ crore)</FieldLabel>
          <Input
            inputMode="decimal"
            placeholder="e.g. 1000"
            value={valueMax}
            onChange={(event) => setValueMax(event.target.value)}
            aria-label="Maximum value in crore rupees"
          />
        </div>

        <div>
          <FieldLabel>Closes from</FieldLabel>
          <Input
            type="date"
            value={filters.closingFrom}
            onChange={(event) => onChange({ closingFrom: event.target.value })}
            aria-label="Closing date from"
          />
        </div>

        <div>
          <FieldLabel>Closes until</FieldLabel>
          <Input
            type="date"
            value={filters.closingTo}
            onChange={(event) => onChange({ closingTo: event.target.value })}
            aria-label="Closing date until"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 rounded border-input accent-[var(--primary)]"
            checked={filters.hasCorrigendum}
            onChange={(event) => onChange({ hasCorrigendum: event.target.checked })}
          />
          Has a corrigendum
        </label>

        {count > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {filters.q && <FilterPill label={`Search: ${filters.q}`} onRemove={() => onChange({ q: "" })} />}
            {filters.status !== "active" && (
              <FilterPill label={`Status: ${filters.status}`} onRemove={() => onChange({ status: "active" })} />
            )}
            {filters.state && <FilterPill label={filters.state} onRemove={() => onChange({ state: "" })} />}
            {filters.subcategory && (
              <FilterPill label={subcategoryLabel ?? filters.subcategory} onRemove={() => onChange({ subcategory: "" })} />
            )}
            {filters.source && (
              <FilterPill label={filters.source.toUpperCase()} onRemove={() => onChange({ source: "" })} />
            )}
            {filters.valueMin && (
              <FilterPill label={`From ₹ ${filters.valueMin} cr`} onRemove={() => onChange({ valueMin: "" })} />
            )}
            {filters.valueMax && (
              <FilterPill label={`Up to ₹ ${filters.valueMax} cr`} onRemove={() => onChange({ valueMax: "" })} />
            )}
            {filters.closingFrom && (
              <FilterPill label={`From ${filters.closingFrom}`} onRemove={() => onChange({ closingFrom: "" })} />
            )}
            {filters.closingTo && (
              <FilterPill label={`Until ${filters.closingTo}`} onRemove={() => onChange({ closingTo: "" })} />
            )}
            <button
              type="button"
              onClick={onClear}
              className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Clear all
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
