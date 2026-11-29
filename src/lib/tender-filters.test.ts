import { describe, expect, it } from "vitest";
import {
  DEFAULT_FILTERS,
  activeFilterCount,
  croreToInr,
  filtersToParams,
  filtersToSearch,
  parseFilters,
} from "./tender-filters";

describe("croreToInr", () => {
  it("turns crore into rupees", () => {
    expect(croreToInr("100")).toBe(1_000_000_000);
    expect(croreToInr("35.68")).toBe(356_800_000);
  });

  it("ignores empty or invalid text", () => {
    expect(croreToInr("")).toBeNull();
    expect(croreToInr("abc")).toBeNull();
    expect(croreToInr("-5")).toBeNull();
  });
});

describe("parseFilters and filtersToSearch", () => {
  it("falls back to the defaults for an empty address", () => {
    expect(parseFilters(new URLSearchParams(""))).toEqual(DEFAULT_FILTERS);
  });

  it("round-trips a set of filters", () => {
    const state = {
      ...DEFAULT_FILTERS,
      q: "tunnel",
      status: "all" as const,
      state: "Jammu and Kashmir",
      hasCorrigendum: true,
      valueMin: "100",
      closingFrom: "2026-12-01",
      sort: "value_desc" as const,
      page: 3,
    };
    const search = filtersToSearch(state);
    expect(parseFilters(search)).toEqual(state);
  });

  it("keeps the address clean when nothing differs from the defaults", () => {
    expect(filtersToSearch(DEFAULT_FILTERS).toString()).toBe("");
  });

  it("ignores values it does not know", () => {
    const parsed = parseFilters(new URLSearchParams("status=weird&sort=nope&page=-2&closing_from=tomorrow"));
    expect(parsed.status).toBe("active");
    expect(parsed.sort).toBe("closing_soon");
    expect(parsed.page).toBe(1);
    expect(parsed.closingFrom).toBe("");
  });
});

describe("filtersToParams", () => {
  it("builds the API query", () => {
    const params = filtersToParams(
      {
        ...DEFAULT_FILTERS,
        q: "  bridge ",
        subcategory: "bridges-tunnels",
        valueMin: "100",
        valueMax: "500",
        closingFrom: "2026-12-01",
        closingTo: "2026-12-31",
        hasCorrigendum: true,
        page: 2,
      },
      12,
    );
    expect(params).toEqual({
      status: "active",
      sort: "closing_soon",
      page: 2,
      page_size: 12,
      q: "bridge",
      subcategory: "bridges-tunnels",
      has_corrigendum: true,
      value_min: 1_000_000_000,
      value_max: 5_000_000_000,
      closing_from: "2026-12-01T00:00:00+05:30",
      closing_to: "2026-12-31T23:59:59+05:30",
    });
  });

  it("leaves out filters that are not set", () => {
    expect(Object.keys(filtersToParams(DEFAULT_FILTERS, 12)).sort()).toEqual(["page", "page_size", "sort", "status"]);
  });
});

describe("activeFilterCount", () => {
  it("counts the filters in use but not sort or page", () => {
    expect(activeFilterCount(DEFAULT_FILTERS)).toBe(0);
    expect(activeFilterCount({ ...DEFAULT_FILTERS, q: "x", status: "all", sort: "value_asc", page: 4 })).toBe(2);
  });
});
