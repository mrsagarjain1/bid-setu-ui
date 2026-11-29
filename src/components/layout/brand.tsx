import { cn } from "@/lib/utils";

/** The bid-setu mark: a bridge (setu) over water, white on the primary colour. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 17h18" />
        <path d="M5 17c0-5 3.1-8 7-8s7 3 7 8" />
        <path d="M9 17v-6.5M12 17V9M15 17v-6.5" />
        <path d="M3 21c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 4.5 0 3 1.2 4.5 0" />
      </svg>
    </span>
  );
}

export function BrandName({ className }: { className?: string }) {
  return <span className={cn("text-sm font-semibold tracking-tight", className)}>bid-setu</span>;
}
