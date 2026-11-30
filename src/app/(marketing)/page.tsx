"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Show, UserButton, useAuth } from "@clerk/nextjs";
import {
  ArrowRight,
  CalendarClock,
  CalendarPlus,
  ChevronDown,
  FileSearch,
  MessageSquare,
  ScanText,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { useStats } from "@/lib/hooks/use-tenders";
import { BrandMark, BrandName } from "@/components/layout/brand";
import { AnimatedCounter } from "@/components/marketing/animated-counter";
import { FloatingCards } from "@/components/marketing/floating-cards";
import { ParticlesBackground } from "@/components/marketing/particles-background";

interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
  gradient: string;
  iconGradient: string;
}

const features: Feature[] = [
  {
    icon: Sparkles,
    title: "A brief in three sizes",
    description: "Five lines for a card, one page for the detail view, and every section for the deep read. The text is written from checked facts.",
    gradient: "from-blue-500/20 to-indigo-500/20",
    iconGradient: "from-blue-500 to-indigo-500",
  },
  {
    icon: CalendarClock,
    title: "Dates after every corrigendum",
    description: "Each corrigendum is applied in order. You see the original date, every change, and any documents that disagree.",
    gradient: "from-amber-500/20 to-orange-500/20",
    iconGradient: "from-amber-500 to-orange-500",
  },
  {
    icon: MessageSquare,
    title: "Ask the tender",
    description: "Ask about one tender or many. Every claim comes with its quote and page, and a claim that cannot be found is left out.",
    gradient: "from-emerald-500/20 to-teal-500/20",
    iconGradient: "from-emerald-500 to-teal-500",
  },
  {
    icon: FileSearch,
    title: "Open the exact page",
    description: "A source such as RFP, p.50 opens the PDF at that page, with the quoted words beside it. No hunting through 200 pages.",
    gradient: "from-purple-500/20 to-pink-500/20",
    iconGradient: "from-purple-500 to-pink-500",
  },
  {
    icon: ScanText,
    title: "Scanned pages are read",
    description: "Pages with no text layer are read with OCR and marked as such, so you know when to check a figure in the PDF.",
    gradient: "from-rose-500/20 to-red-500/20",
    iconGradient: "from-rose-500 to-red-500",
  },
  {
    icon: CalendarPlus,
    title: "Deadlines in your calendar",
    description: "Download the dates of a tender as a calendar file for Google, Outlook or Apple Calendar.",
    gradient: "from-violet-500/20 to-indigo-500/20",
    iconGradient: "from-violet-500 to-indigo-500",
  },
];

const steps = [
  {
    number: "1",
    title: "The model reads",
    text: "The notice, the RFP and every corrigendum are read. Each fact must come back with its document, its page and the exact words.",
  },
  {
    number: "2",
    title: "Code finds the quote",
    text: "The words are looked up on that page of the stored text. If they are not there, the fact is dropped, not shown.",
  },
  {
    number: "3",
    title: "Figures and dates are checked",
    text: "An amount or a date must appear inside its quote. The timeline is worked out by code, so a model cannot move a deadline.",
  },
];

const containerVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.12 } } };
const cardVariants = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] as [number, number, number, number] } },
};

/** The three live counters. They call the API, so the page mounts this only for a signed-in visitor. */
function LiveNumbers() {
  const stats = useStats();

  return (
    <section aria-label="Numbers" className="relative z-10 px-6 py-32 md:py-40">
      <div className="mx-auto max-w-5xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          <h2 className="text-3xl font-bold tracking-tight text-black drop-shadow-[0_1px_2px_rgba(255,255,255,0.8)] sm:text-4xl lg:text-5xl">
            Right now
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-lg text-black/60 drop-shadow-[0_1px_2px_rgba(255,255,255,0.8)]">
            Live from the tenders collected so far.
          </p>
        </motion.div>
        <div className="mt-20 grid gap-12 sm:grid-cols-3">
          <AnimatedCounter value={stats.data?.active_tenders ?? null} label="Active tenders" />
          <AnimatedCounter value={stats.data?.closing_within_7_days ?? null} label="Closing in 7 days" />
          <AnimatedCounter value={stats.data?.active_with_corrigendum ?? null} label="With a corrigendum" />
        </div>
      </div>
    </section>
  );
}

export default function LandingPage() {
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.8], [1, 0.95]);
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 100]);
  const { isSignedIn } = useAuth();

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-white">
      <ParticlesBackground />

      <header className="absolute top-0 right-0 z-30 flex items-center gap-3 p-4 sm:p-6">
        <Show when="signed-out">
          <Link
            href="/sign-in"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-white/80 px-5 text-sm font-semibold text-foreground shadow-sm backdrop-blur-sm transition-colors hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            Sign in
          </Link>
        </Show>
        <Show when="signed-in">
          <UserButton />
        </Show>
      </header>

      {/* Hero */}
      <section ref={heroRef} aria-label="Hero" className="relative z-10 flex min-h-screen flex-col items-center justify-center px-6">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="animate-slow-spin absolute -top-1/4 -left-1/4 h-[150%] w-[150%]">
            <div className="absolute top-1/4 left-1/4 h-[400px] w-[400px] rounded-full bg-indigo-200/30 blur-[100px]" />
            <div className="absolute top-1/2 right-1/4 h-[350px] w-[350px] rounded-full bg-violet-200/20 blur-[80px]" />
            <div className="absolute bottom-1/3 left-1/2 h-[300px] w-[300px] rounded-full bg-blue-200/20 blur-[80px]" />
          </div>
        </div>

        <FloatingCards />

        <motion.div
          style={{ opacity: heroOpacity, scale: heroScale, y: heroY }}
          className="relative z-20 mx-auto max-w-4xl px-8 py-12 text-center"
        >
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/80 px-4 py-1.5 shadow-sm backdrop-blur-sm"
          >
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-primary" />
            </span>
            <span className="text-sm font-medium text-primary">Road tenders, read and checked</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3, ease: "easeOut" }}
            className="text-5xl font-extrabold tracking-tight text-black drop-shadow-[0_1px_2px_rgba(255,255,255,0.8)] sm:text-6xl lg:text-7xl"
          >
            bid-setu
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.5 }}
            className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed font-medium text-black/70 drop-shadow-[0_1px_2px_rgba(255,255,255,0.8)] sm:text-xl lg:text-2xl"
          >
            Reads every document of an Indian road tender, writes the brief, tracks each corrigendum, and shows the page and the
            exact words behind every fact.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.7 }}
            className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center"
          >
            <Link
              href="/dashboard"
              className="group relative inline-flex h-12 items-center justify-center overflow-hidden rounded-xl bg-primary px-8 text-base font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:scale-[1.02] hover:shadow-xl hover:shadow-primary/30 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              <span className="relative z-10 flex items-center gap-2">
                Open the dashboard
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
              <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
            </Link>
            <Link
              href="/tenders"
              className="inline-flex h-12 items-center justify-center rounded-xl border border-border bg-white/70 px-8 text-base font-semibold text-foreground transition-all hover:scale-[1.02] hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              Browse tenders
            </Link>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5, duration: 1 }}
          className="absolute bottom-8 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2"
        >
          <span className="text-sm font-semibold tracking-widest text-black uppercase drop-shadow-[0_1px_3px_rgba(255,255,255,0.9)]">Scroll to explore</span>
          <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}>
            <ChevronDown className="size-6 text-black" />
          </motion.div>
        </motion.div>
      </section>

      {/* Features */}
      <section aria-label="Features" className="relative z-10 px-6 py-32 md:py-40">
        <div className="mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            <h2 className="text-3xl font-bold tracking-tight text-black drop-shadow-[0_1px_2px_rgba(255,255,255,0.8)] sm:text-4xl lg:text-5xl">
              Everything you need before you bid
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-black/60 drop-shadow-[0_1px_2px_rgba(255,255,255,0.8)]">
              A tender is hundreds of pages and four corrigenda. bid-setu reads them so you can start from the answer.
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            className="mt-20 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {features.map((feature) => (
              <motion.div
                key={feature.title}
                variants={cardVariants}
                className="group relative rounded-2xl border border-white/60 bg-white/70 p-7 shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5"
              >
                <div className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${feature.gradient} opacity-0 transition-opacity duration-300 group-hover:opacity-100`} />
                <div className="relative">
                  <div
                    className={`flex size-12 items-center justify-center rounded-xl bg-gradient-to-br ${feature.iconGradient} shadow-lg transition-transform duration-300 group-hover:scale-110`}
                  >
                    <feature.icon className="size-6 text-white" />
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-foreground">{feature.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{feature.description}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* How a fact is checked */}
      <section aria-label="How a fact is checked" className="relative z-10 px-6 py-24 md:py-32">
        <div className="mx-auto max-w-5xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            <h2 className="text-3xl font-bold tracking-tight text-black drop-shadow-[0_1px_2px_rgba(255,255,255,0.8)] sm:text-4xl">
              A fact is shown only after its quote is found
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-lg text-black/60 drop-shadow-[0_1px_2px_rgba(255,255,255,0.8)]">
              A language model can misread a page. So the code, not the model, decides what you see.
            </p>
          </motion.div>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {steps.map((step) => (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5 }}
                className="rounded-2xl border border-white/60 bg-white/70 p-7 shadow-sm backdrop-blur-md"
              >
                <span className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{step.number}</span>
                <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Live numbers: only for a signed-in visitor, because the API answers only to one */}
      {isSignedIn && <LiveNumbers />}

      {/* Call to action */}
      <section aria-label="Get started" className="relative z-10 px-6 py-24 md:py-32">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="relative mx-auto max-w-4xl overflow-hidden rounded-3xl border border-white/60 bg-white/60 p-12 text-center shadow-sm backdrop-blur-lg md:p-16"
        >
          <div className="absolute top-0 left-0 size-48 rounded-full bg-indigo-200/40 blur-[60px]" />
          <div className="absolute right-0 bottom-0 size-48 rounded-full bg-violet-200/40 blur-[60px]" />
          <div className="relative">
            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Start with a tender</h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
              Open one, read its brief, and click any source to see the page it came from.
            </p>
            <div className="mt-8">
              <Link
                href="/tenders"
                className="group inline-flex h-12 items-center justify-center rounded-xl bg-primary px-10 text-base font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:scale-[1.02] hover:shadow-xl hover:shadow-primary/30"
              >
                <span className="flex items-center gap-2">
                  Browse tenders
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </div>
          </div>
        </motion.div>
      </section>

      <footer className="relative z-10 border-t border-gray-200/50 bg-white/40 px-6 py-10 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 sm:flex-row sm:justify-between">
          <div className="flex items-center gap-2">
            <BrandMark />
            <BrandName className="text-base" />
          </div>
          <p className="text-center text-sm text-muted-foreground">
            A reading aid, not the tender. Check the portal for the latest dates before you rely on them.
          </p>
        </div>
      </footer>
    </div>
  );
}
