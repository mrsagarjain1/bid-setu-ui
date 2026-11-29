import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-5xl font-bold text-primary">404</p>
      <h1 className="text-xl font-semibold">This page does not exist</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        The address may be wrong, or the tender was removed from the portal.
      </p>
      <Link href="/dashboard" className={cn(buttonVariants({ variant: "default" }))}>
        Go to the dashboard
      </Link>
    </div>
  );
}
