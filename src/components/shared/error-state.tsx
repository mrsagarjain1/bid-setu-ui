import { cn } from "@/lib/utils";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface ErrorStateProps {
  title: string;
  description?: string;
  onRetry?: () => void;
  backLink?: { label: string; href: string };
  className?: string;
}

export function ErrorState({
  title,
  description,
  onRetry,
  backLink,
  className,
}: ErrorStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center py-16 px-6 text-center",
        className
      )}
    >
      <div className="mb-4">
        <AlertCircle className="size-10 text-destructive" />
      </div>
      <h3 className="text-lg font-medium text-foreground">{title}</h3>
      {description && (
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          {description}
        </p>
      )}
      <div className="mt-6 flex items-center gap-3">
        {onRetry && (
          <Button onClick={onRetry} variant="outline">
            Try again
          </Button>
        )}
        {backLink && (
          <Link
            href={backLink.href}
            className="text-sm font-medium text-muted-foreground hover:text-foreground underline-offset-4 hover:underline transition-colors"
          >
            {backLink.label}
          </Link>
        )}
      </div>
    </div>
  );
}
