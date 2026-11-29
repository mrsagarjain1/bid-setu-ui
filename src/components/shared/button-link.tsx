import Link from "next/link";
import type { VariantProps } from "class-variance-authority";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ButtonLinkProps = VariantProps<typeof buttonVariants> & {
  href: string;
  /** Opens in a new tab, for pages outside the app (the portal, a PDF, a calendar file). */
  external?: boolean;
  /** Ask the browser to save the file instead of opening it. */
  download?: boolean;
  className?: string;
  children: React.ReactNode;
};

/** A link that looks like a button (a real <a>, so it can be opened in a new tab). */
export function ButtonLink({
  href,
  external = false,
  download = false,
  variant,
  size,
  className,
  children,
}: ButtonLinkProps) {
  const classes = cn(buttonVariants({ variant, size }), className);
  if (external || download) {
    return (
      <a
        href={href}
        className={classes}
        {...(download ? { download: true } : { target: "_blank", rel: "noopener noreferrer" })}
      >
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      {children}
    </Link>
  );
}
