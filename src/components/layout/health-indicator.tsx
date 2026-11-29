"use client";

import { useHealthPoll } from "@/lib/hooks/use-health-poll";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

/**
 * A coloured dot for the bid-setu API: green when it answers, red when it does not, grey before the
 * first check. After three failures in a row a tooltip says how to start it.
 */
export function HealthIndicator() {
  const { status, consecutiveFailures } = useHealthPoll();

  const dot = status === "healthy" ? "bg-green-500" : status === "unhealthy" ? "bg-red-500" : "bg-gray-400";
  const label = status === "healthy" ? "API connected" : status === "unhealthy" ? "API not reachable" : "Checking API";

  const indicator = (
    <div className="flex items-center gap-2 px-3 py-2">
      <span className={`inline-block h-2.5 w-2.5 rounded-full transition-colors duration-300 ${dot}`} aria-hidden="true" />
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );

  if (consecutiveFailures >= 3) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger render={<div role="status" tabIndex={0} aria-label="API health status" />}>
            {indicator}
          </TooltipTrigger>
          <TooltipContent side="right">
            The bid-setu API may be offline. Start it with: uv run bid-setu-api
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <div role="status" aria-label="API health status">
      {indicator}
    </div>
  );
}
