"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp } from "lucide-react";

/** A button that appears once the page area (the element with this id) is scrolled down. */
export function ScrollToTop({ targetId = "main" }: { targetId?: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const element = document.getElementById(targetId);
    if (!element) return;
    const onScroll = () => setShow(element.scrollTop > 400);
    element.addEventListener("scroll", onScroll, { passive: true });
    return () => element.removeEventListener("scroll", onScroll);
  }, [targetId]);

  return (
    <AnimatePresence>
      {show && (
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          onClick={() => document.getElementById(targetId)?.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed right-6 bottom-6 z-40 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          aria-label="Scroll to top"
        >
          <ArrowUp className="size-4" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
