import type { TenderListParams } from "@/lib/api-types";

export type SortKey = "closing_soon" | "latest_updated" | "value_desc" | "value_asc" | "closing_latest";
export type StatusFilter = "active" | "expired" | "all";

export interface TenderFilterState {
  q: string;
  status: StatusFilter;
  state: string;
  subcategory: string;
  source: string;
  hasCorrigendum: boolean;
  /** Rupees in crore, as typed by the user. */
  valueMin: string;
  valueMax: string;
  /** Calendar days, "YYYY-MM-DD". */
  closingFrom: string;
  closingTo: string;
  sort: SortKey;
  page: number;
}

export const DEFAULT_FILTERS: TenderFilterState = {
  q: "",
  status: "active",
  state: "",
  subcategory: "",
  source: "",
  hasCorrigendum: false,
  valueMin: "",
  valueMax: "",
  closingFrom: "",
  closingTo: "",
  sort: "closing_soon",
  page: 1,
};

export const SORT_LABELS: Record<SortKey, string> = {
  closing_soon: "Closing soonest",
  latest_updated: "Recently updated",
  value_desc: "Value, high to low",
  value_asc: "Value, low to high",
  closing_latest: "Closing latest",
};

const STATUSES: readonly StatusFilter[] = ["active", "expired", "all"];
const SORTS = Object.keys(SORT_LABELS) as SortKey[];
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const CRORE = 10_000_000;

/** A typed crore amount as rupees, or null when it is empty or not a positive number. */
export function croreToInr(text: string): number | null {
  const value = Number(text.trim());
  if (!text.trim() || !Number.isFinite(value) || value < 0) return null;
  return Math.round(value * CRORE);
}

export function parseFilters(search: URLSearchParams): TenderFilterState {
  const status = search.get("status") as StatusFilter | null;
  const sort = search.get("sort") as SortKey | null;
  const page = Number(search.get("page"));
  const day = (key: string) => {
    const value = search.get(key) ?? "";
    return DAY.test(value) ? value : "";
  };
  return {
    q: search.get("q") ?? "",
    status: status && STATUSES.includes(status) ? status : DEFAULT_FILTERS.status,
    state: search.get("state") ?? "",
    subcategory: search.get("subcategory") ?? "",
    source: search.get("source") ?? "",
    hasCorrigendum: search.get("has_corrigendum") === "true",
    valueMin: search.get("value_min") ?? "",
    valueMax: search.get("value_max") ?? "",
    closingFrom: day("closing_from"),
    closingTo: day("closing_to"),
    sort: sort && SORTS.includes(sort) ? sort : DEFAULT_FILTERS.sort,
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  };
}

/** Only what differs from the defaults goes into the address, so the plain list has a clean URL. */
export function filtersToSearch(state: TenderFilterState): URLSearchParams {
  const search = new URLSearchParams();
  const set = (key: string, value: string, fallback = "") => {
    if (value && value !== fallback) search.set(key, value);
  };
  set("q", state.q);
  set("status", state.status, DEFAULT_FILTERS.status);
  set("state", state.state);
  set("subcategory", state.subcategory);
  set("source", state.source);
  if (state.hasCorrigendum) search.set("has_corrigendum", "true");
  set("value_min", state.valueMin);
  set("value_max", state.valueMax);
  set("closing_from", state.closingFrom);
  set("closing_to", state.closingTo);
  set("sort", state.sort, DEFAULT_FILTERS.sort);
  if (state.page > 1) search.set("page", String(state.page));
  return search;
}

export function filtersToParams(state: TenderFilterState, pageSize: number): TenderListParams {
  const params: TenderListParams = {
    status: state.status,
    sort: state.sort,
    page: state.page,
    page_size: pageSize,
  };
  if (state.q.trim()) params.q = state.q.trim();
  if (state.state) params.state = state.state;
  if (state.subcategory) params.subcategory = state.subcategory;
  if (state.source) params.source = state.source as TenderListParams["source"];
  if (state.hasCorrigendum) params.has_corrigendum = true;
  const min = croreToInr(state.valueMin);
  const max = croreToInr(state.valueMax);
  if (min !== null) params.value_min = min;
  if (max !== null) params.value_max = max;
  if (state.closingFrom) params.closing_from = `${state.closingFrom}T00:00:00+05:30`;
  if (state.closingTo) params.closing_to = `${state.closingTo}T23:59:59+05:30`;
  return params;
}

/** How many filters (besides sort and page) are in use. */
export function activeFilterCount(state: TenderFilterState): number {
  return [
    state.q,
    state.status !== DEFAULT_FILTERS.status,
    state.state,
    state.subcategory,
    state.source,
    state.hasCorrigendum,
    croreToInr(state.valueMin) !== null,
    croreToInr(state.valueMax) !== null,
    state.closingFrom,
    state.closingTo,
  ].filter(Boolean).length;
}
