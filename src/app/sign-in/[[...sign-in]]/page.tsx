import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";
import { BrandMark, BrandName } from "@/components/layout/brand";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4 py-10">
      <Link href="/" className="flex items-center gap-2.5" aria-label="bid-setu home">
        <BrandMark />
        <BrandName className="text-xl" />
      </Link>
      <Suspense>
        <SignIn />
      </Suspense>
    </main>
  );
}
