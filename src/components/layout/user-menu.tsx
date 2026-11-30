"use client";

import { UserButton } from "@clerk/nextjs";
import { cn } from "@/lib/utils";

interface UserMenuProps {
  /** Show the name next to the picture. Turn it off in a narrow sidebar and in the phone header. */
  showName?: boolean;
  /** Spacing and alignment from the place where the menu sits. */
  className?: string;
}

/** The signed-in user's picture and name. Selecting it opens Clerk's menu: manage account, sign out. */
export function UserMenu({ showName = true, className }: UserMenuProps) {
  return (
    <div className={cn("flex items-center", className)}>
      <UserButton
        showName={showName}
        appearance={{
          elements: {
            // Clerk puts the name before the picture; the sidebar puts the icon first, so do the same here.
            userButtonBox: { flexDirection: "row-reverse" },
            userButtonOuterIdentifier: { paddingLeft: 0, paddingRight: "0.625rem" },
          },
        }}
        fallback={<span className="size-7 animate-pulse rounded-full bg-muted" aria-hidden="true" />}
      />
    </div>
  );
}
