"use client";

import { motion } from "framer-motion";
import { BadgeCheck, BookOpen, CalendarClock, CalendarDays, FilePenLine, FileText, Landmark, Scale } from "lucide-react";

// Facts from a real tender in the sample data (the Singhpora-Vailoo tunnel on NH-244).
const floatingItems = [
  { icon: FileText, label: "Bid security ₹35.68 cr", x: "2%", y: "12%", delay: 0, rotate: -4 },
  { icon: CalendarClock, label: "Due date moved 3 times", x: "5%", y: "42%", delay: 2.5, rotate: 3 },
  { icon: BookOpen, label: "RFP, page 50", x: "3%", y: "68%", delay: 5, rotate: -2 },
  { icon: Landmark, label: "NH-244 tunnel, EPC", x: "8%", y: "88%", delay: 7, rotate: 4 },
  { icon: FilePenLine, label: "Corrigendum 4 applied", x: "76%", y: "10%", delay: 1.5, rotate: 3 },
  { icon: BadgeCheck, label: "103 of 103 facts checked", x: "80%", y: "38%", delay: 4, rotate: -3 },
  { icon: Scale, label: "Net worth ₹356.75 cr", x: "74%", y: "62%", delay: 6, rotate: 2 },
  { icon: CalendarDays, label: "Pre-bid meeting 15 Oct", x: "78%", y: "85%", delay: 3.5, rotate: -4 },
];

export function FloatingCards() {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 hidden overflow-hidden lg:block" aria-hidden="true">
      {floatingItems.map((item) => (
        <motion.div
          key={item.label}
          className="absolute flex items-center gap-3 rounded-xl border border-gray-200 bg-white/90 px-5 py-3 shadow-md backdrop-blur-sm"
          style={{ left: item.x, top: item.y, rotate: `${item.rotate}deg` }}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: [0, 0.9, 0.9, 0], scale: [0.8, 1, 1, 0.9], y: [0, -12, -12, 0] }}
          transition={{ duration: 9, delay: item.delay, repeat: Infinity, ease: "easeInOut" }}
        >
          <item.icon className="size-5 text-primary" />
          <span className="text-sm font-medium text-gray-700">{item.label}</span>
        </motion.div>
      ))}
    </div>
  );
}
