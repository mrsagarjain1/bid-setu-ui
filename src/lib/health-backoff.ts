export const BASE_INTERVAL_MS = 30_000;
export const MAX_INTERVAL_MS = 120_000;

/**
 * How long to wait before the next health check. Every 30 seconds while things work. After three
 * failures in a row the wait doubles (30, 60, 120 seconds) and stays at two minutes.
 */
export function calculatePollInterval(consecutiveFailures: number): number {
  if (consecutiveFailures < 3) return BASE_INTERVAL_MS;
  return Math.min(BASE_INTERVAL_MS * 2 ** (consecutiveFailures - 3), MAX_INTERVAL_MS);
}
