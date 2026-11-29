"use client";

import { useEffect, useState } from "react";
import { getHealth } from "@/lib/api-client";
import { calculatePollInterval } from "@/lib/health-backoff";

export type HealthStatus = "healthy" | "unhealthy" | "unknown";

interface HealthPoll {
  status: HealthStatus;
  consecutiveFailures: number;
}

/** Checks GET /health now and then. The API answers 503 when the database cannot be reached. */
export function useHealthPoll(): HealthPoll {
  const [state, setState] = useState<HealthPoll>({ status: "unknown", consecutiveFailures: 0 });

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;

    const poll = async () => {
      try {
        await getHealth();
        failures = 0;
        if (!cancelled) setState({ status: "healthy", consecutiveFailures: 0 });
      } catch {
        failures += 1;
        if (!cancelled) setState({ status: "unhealthy", consecutiveFailures: failures });
      }
      if (!cancelled) timer = setTimeout(poll, calculatePollInterval(failures));
    };

    void poll();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, []);

  return state;
}
