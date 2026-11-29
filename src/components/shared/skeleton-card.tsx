import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface SkeletonCardProps {
  lines?: number;
  className?: string;
}

export function SkeletonCard({ lines = 3, className }: SkeletonCardProps) {
  return (
    <Card className={cn("shadow-sm", className)}>
      <CardContent className="space-y-3">
        {Array.from({ length: lines }).map((_, i) => (
          <Skeleton
            key={i}
            className={cn(
              "h-4 rounded",
              i === 0 && "w-3/4",
              i === lines - 1 && "w-1/2",
              i !== 0 && i !== lines - 1 && "w-full"
            )}
          />
        ))}
      </CardContent>
    </Card>
  );
}
