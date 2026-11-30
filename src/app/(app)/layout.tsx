"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { BrandMark, BrandName } from "@/components/layout/brand";
import { CommandPalette } from "@/components/layout/command-palette";
import { HealthIndicator } from "@/components/layout/health-indicator";
import { MobileDrawer } from "@/components/layout/mobile-drawer";
import { NavProgress } from "@/components/layout/nav-progress";
import { Sidebar } from "@/components/layout/sidebar";
import { UserMenu } from "@/components/layout/user-menu";
import { DocumentViewerProvider } from "@/components/documents/document-viewer-provider";
import { ScrollToTop } from "@/components/shared/scroll-to-top";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  return (
    <DocumentViewerProvider>
      <div className="flex h-screen overflow-hidden">
        <NavProgress />
        <CommandPalette />

        {/* Desktop sidebar */}
        <div className="hidden border-r border-border md:flex md:flex-col">
          <Sidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed((previous) => !previous)} />
          <div className="mt-auto border-t border-border">
            <UserMenu showName={!collapsed} className={collapsed ? "w-16 justify-center py-2" : "px-3 py-2"} />
            <div className="border-t border-border">
              <HealthIndicator />
            </div>
          </div>
        </div>

        {/* Main area */}
        <div className="flex flex-1 flex-col overflow-hidden">
          <header className="flex items-center gap-3 border-b border-border px-4 py-3 md:hidden">
            <MobileDrawer />
            <BrandMark />
            <BrandName className="text-base" />
            <UserMenu showName={false} className="ml-auto" />
          </header>

          <main id="main" className="flex-1 overflow-y-auto p-4 md:p-6" aria-label="Main content">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="min-h-full"
            >
              {children}
            </motion.div>
          </main>
        </div>
        <ScrollToTop />
      </div>
    </DocumentViewerProvider>
  );
}
