"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";

interface AnimatedCounterProps {
  /** The number to count up to, or null when it is not known (the API cannot be reached). */
  value: number | null;
  label: string;
}

export function AnimatedCounter({ value, label }: AnimatedCounterProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!inView || value === null) return;
    const steps = 40;
    let step = 0;
    const timer = setInterval(() => {
      step += 1;
      setCount(step >= steps ? value : Math.round((value * step) / steps));
      if (step >= steps) clearInterval(timer);
    }, 40);
    return () => clearInterval(timer);
  }, [inView, value]);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, scale: 0.8 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="relative text-center"
    >
      <div className="relative">
        <div className="absolute inset-0 scale-150 rounded-full bg-indigo-200/60 blur-2xl" />
        <p className="relative text-5xl font-bold tracking-tight text-foreground tabular-nums sm:text-6xl lg:text-7xl">
          {value === null ? "-" : count}
        </p>
      </div>
      <p className="mt-3 text-sm font-medium tracking-wider text-muted-foreground uppercase">{label}</p>
    </motion.div>
  );
}
