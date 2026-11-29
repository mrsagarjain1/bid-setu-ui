import { describe, expect, it } from "vitest";
import { calculatePollInterval } from "./health-backoff";

describe("calculatePollInterval", () => {
  it("checks every 30 seconds while the API answers", () => {
    expect(calculatePollInterval(0)).toBe(30_000);
    expect(calculatePollInterval(2)).toBe(30_000);
  });

  it("waits longer after three failures in a row, up to two minutes", () => {
    expect(calculatePollInterval(3)).toBe(30_000);
    expect(calculatePollInterval(4)).toBe(60_000);
    expect(calculatePollInterval(5)).toBe(120_000);
    expect(calculatePollInterval(40)).toBe(120_000);
  });
});
