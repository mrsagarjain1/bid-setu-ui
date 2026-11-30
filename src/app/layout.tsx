import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { shadcn } from "@clerk/ui/themes";
import { Toaster } from "sonner";
import { QueryProvider } from "@/components/providers/query-provider";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "bid-setu",
    template: "%s | bid-setu",
  },
  description:
    "Road tenders, read and checked. Briefs, corrigendum timelines and answers with the page and the exact words behind every fact.",
};

export const viewport: Viewport = {
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" style={{ colorScheme: "light" }}>
      <body className={`${inter.variable} font-sans antialiased`}>
        <ClerkProvider afterSignOutUrl="/" appearance={{ theme: shadcn }}>
          <QueryProvider>
            {children}
            <Toaster theme="light" richColors closeButton position="bottom-right" />
          </QueryProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
