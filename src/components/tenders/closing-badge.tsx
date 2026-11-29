import { Clock } from "lucide-react";
import type { TenderStatus } from "@/lib/api-types";
import { closingLabel, closingTone, type ClosingTone } from "@/lib/format";
import { cn } from "@/lib/utils";

const TONE_CLASS: Record<ClosingTone, string> = {
  urgent: "border-red-200 bg-red-50 text-red-700",
  soon: "border-amber-200 bg-amber-50 text-amber-800",
  normal: "border-transparent bg-secondary text-secondary-foreground",
  closed: "border-transparent bg-muted text-muted-foreground",
};

/** "18 days left", coloured red in the last 3 days and amber in the last 7. */
export function ClosingBadge({
  days,
  status,
  className,
}: {
  days: number | null;
  status: TenderStatus;
  className?: string;
}) {
  const tone = closingTone(days, status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        TONE_CLASS[tone],
        className,
      )}
    >
      <Clock className="size-3" aria-hidden="true" />
      {closingLabel(days, status)}
    </span>
  );
}
