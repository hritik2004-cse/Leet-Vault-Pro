"use client";

import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HelpCircle, X, Keyboard, ChevronRight, Lightbulb, BookOpen, Zap } from "lucide-react";
import { usePathname } from "next/navigation";
import Link from "next/link";

interface PageHelp {
  title: string;
  emoji: string;
  description: string;
  tips: string[];
  shortcuts?: string[];
  quickLinks?: { label: string; href: string }[];
}

const PAGE_HELP: Record<string, PageHelp> = {
  "/dashboard": {
    title: "Dashboard",
    emoji: "🏠",
    description: "Your command center — Career Readiness Score, heatmap, and AI recommendations.",
    tips: [
      "Career Readiness Score™ combines solved count, revision mastery, and review grades.",
      "The Git Heatmap shows 16 weeks of coding activity. Dark purple = most active day.",
      "The AI Recommendation updates daily based on your SRS decay.",
      "Weekly bar chart shows real solves from your vault — add solutions to see it fill up!",
      "Company Readiness (Google, Amazon) auto-calculates from company-tagged problems."
    ],
    shortcuts: ["Ctrl+K — Command Palette", "+ Add Solution — top right", "Streak resets if you miss a day"],
    quickLinks: [
      { label: "Add Solution", href: "/problems/new" },
      { label: "Start Revising", href: "/revision" }
    ]
  },
  "/problems": {
    title: "Problems Catalog",
    emoji: "📚",
    description: "Your personal library of all solved problems.",
    tips: [
      "Filter by Difficulty, Topic, Language, or Company Tag using the dropdowns.",
      "Click any problem card to open the full solution workspace with code editor and AI review.",
      "Use Grid/List toggle to switch between card view and compact table view.",
      "Stars (⭐) mark your favorite problems for quick pre-interview review.",
      "Duplicate a solution to create an optimized variant without losing history."
    ],
    shortcuts: ["Ctrl+K — Search any problem instantly"],
    quickLinks: [{ label: "Add New Solution", href: "/problems/new" }]
  },
  "/problems/new": {
    title: "Add Solution",
    emoji: "✍️",
    description: "Log a new solved problem with code, notes, and metadata.",
    tips: [
      "Set Topic Tags accurately — they power your Analytics radar chart and AI recommendations.",
      "Add Company Tags (Google, Amazon) to boost your company-specific readiness scores.",
      "Set Revision Status to 'Need Revision' to schedule it for SRS review automatically.",
      "Add time/space complexity for more accurate AI review and Career Readiness Score.",
      "After submitting, link the problem to a Curated Track from the Collections page."
    ],
    shortcuts: ["Tab through fields", "Ctrl+Enter to submit"],
    quickLinks: [{ label: "View Problems Catalog", href: "/problems" }]
  },
  "/revision": {
    title: "SRS Revision Queue",
    emoji: "🧠",
    description: "Spaced Repetition System — scientific scheduling to maximize long-term memory.",
    tips: [
      "SRS uses the SM-2 algorithm: 'Easy' → longer gap, 'Again' → review tomorrow.",
      "Red card = overdue. Yellow = due today. Green = mastered.",
      "Aim to clear your queue daily — skipping causes exponential backlog.",
      "Rating 'Easy' moves a problem to 16+ day intervals automatically.",
      "Be honest with yourself — rating 'Easy' when unsure hurts long-term retention."
    ],
    shortcuts: ["1=Again  2=Hard  3=Good  4=Easy"],
    quickLinks: [{ label: "Add Problems to Revise", href: "/problems/new" }]
  },
  "/collections": {
    title: "Curated Tracks",
    emoji: "🗂️",
    description: "Blind 75, NeetCode 150, and custom study folders.",
    tips: [
      "Blind 75 and NeetCode 150 show the full question list — solved ones auto-highlight green.",
      "Click a solved problem's → arrow to jump directly to your solution.",
      "Use 'Auto-link All' to instantly connect all your saved solutions to a folder.",
      "Create custom folders (e.g., 'Google Prep', 'DP Week') for themed study.",
      "Progress bars update automatically when you solve new matching problems."
    ],
    quickLinks: [
      { label: "Add Solution to Track", href: "/problems/new" },
      { label: "View Problems", href: "/problems" }
    ]
  },
  "/analytics": {
    title: "Deep Analytics",
    emoji: "📊",
    description: "Skill radar, topic breakdown, difficulty distribution, and SRS mastery trends.",
    tips: [
      "The Radar Chart shows strength across 8 DSA domains — aim for a balanced shape.",
      "Difficulty Pie updates in real-time as you log new solutions.",
      "SRS Mastery Trend tracks weekly mastery progress from actual review timestamps.",
      "Strongest/Weakest Topic cards drive AI chatbot recommendations.",
      "Share your Analytics with recruiters to demonstrate consistent practice."
    ],
    quickLinks: [{ label: "Add More Solutions", href: "/problems/new" }]
  },
  "/interviews": {
    title: "Interview Log",
    emoji: "🏢",
    description: "Track mock interviews, company applications, and readiness scores.",
    tips: [
      "Log every mock interview — the AI calculates your readiness score from grades.",
      "Add company-specific sessions to boost company readiness metrics on the dashboard.",
      "Include notes about what went wrong — they become AI training data.",
      "Track Communication Score separately from Technical Score — both matter.",
      "Review past sessions before a real interview to spot recurring patterns."
    ],
    quickLinks: [{ label: "View Dashboard Stats", href: "/dashboard" }]
  },
  "/learning-map": {
    title: "Learning Map",
    emoji: "🗺️",
    description: "Visual dependency graph showing how DSA topics connect.",
    tips: [
      "Green node = Mastered, Yellow = Learning, Red = Weak, Gray = Not started.",
      "Click any node to see which problems in your vault belong to that topic.",
      "Follow arrows — master Arrays before attempting Sliding Window.",
      "The graph updates in real-time as you add and solve more problems.",
      "Use this as your study roadmap — start from foundational nodes and work outward."
    ],
    quickLinks: [{ label: "Solve Weak Topics", href: "/problems" }]
  },
  "/notifications": {
    title: "Notifications",
    emoji: "🔔",
    description: "Revision reminders, achievements, weekly reports, and system updates.",
    tips: [
      "Red notifications = overdue revisions — tackle these first to avoid memory decay.",
      "Achievement notifications unlock automatically as you hit milestones.",
      "Weekly AI reports appear summarizing your previous week's progress.",
      "Click any notification to navigate directly to the relevant page.",
      "Clear completed notifications to keep your queue focused."
    ],
    quickLinks: [
      { label: "Start Revising", href: "/revision" },
      { label: "View Dashboard", href: "/dashboard" }
    ]
  }
};

const DEFAULT_HELP: PageHelp = {
  title: "LeetVault Pro",
  emoji: "💡",
  description: "A premium developer learning platform for coding interview mastery.",
  tips: [
    "Use the sidebar to navigate between all major features.",
    "Press Ctrl+K anywhere to open the Command Palette for quick navigation.",
    "Click the 💬 chat bubble (bottom right) to ask LeetBot anything.",
    "Your Career Readiness Score updates live as you solve and revise problems.",
    "Share your /portfolio page with recruiters to show off your progress."
  ],
  shortcuts: ["Ctrl+K — Command Palette"],
  quickLinks: [{ label: "Go to Dashboard", href: "/dashboard" }]
};

export function HelpWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"tips" | "shortcuts">("tips");

  const help = useMemo(() => {
    if (PAGE_HELP[pathname]) return PAGE_HELP[pathname];
    const match = Object.keys(PAGE_HELP).find(k => pathname.startsWith(k) && k !== "/");
    return match ? PAGE_HELP[match] : DEFAULT_HELP;
  }, [pathname]);

  return (
    <>
      {/* FLOATING ? BUTTON — stacked above feedback, right side */}
      <AnimatePresence>
        {!open && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.93 }}
            onClick={() => setOpen(true)}
            className="fixed bottom-[148px] right-6 z-50 w-10 h-10 rounded-full bg-slate-800/90 hover:bg-slate-700 border border-white/10 shadow-lg shadow-black/40 flex items-center justify-center cursor-pointer backdrop-blur-sm"
            title="Page Help & Tips"
          >
            <HelpCircle className="w-5 h-5 text-indigo-400" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* HELP DRAWER — slides in from bottom-right */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="fixed bottom-6 right-6 z-50 w-[340px] max-w-[calc(100vw-24px)] max-h-[520px] flex flex-col rounded-2xl shadow-2xl shadow-black/50 border border-white/8 overflow-hidden"
            style={{ background: "linear-gradient(145deg, rgba(13,10,28,0.98) 0%, rgba(9,8,22,0.98) 100%)" }}
          >
            {/* HEADER */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="text-xl leading-none">{help.emoji}</span>
                <div>
                  <p className="text-sm font-bold text-white leading-tight">{help.title}</p>
                  <p className="text-xs text-indigo-400 font-semibold uppercase tracking-wide">Help & Tips</p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/8 text-slate-500 hover:text-slate-300 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* DESCRIPTION */}
            <p className="px-4 py-3 text-xs text-slate-400 border-b border-white/5 leading-relaxed shrink-0">
              {help.description}
            </p>

            {/* TABS */}
            <div className="flex px-4 pt-3 gap-1.5 shrink-0">
              <button
                onClick={() => setTab("tips")}
                className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full transition-all ${
                  tab === "tips"
                    ? "bg-indigo-500/15 text-indigo-300 border border-indigo-500/25"
                    : "text-slate-500 hover:text-slate-300 hover:bg-white/5"
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5" /> Tips
              </button>
              {help.shortcuts && (
                <button
                  onClick={() => setTab("shortcuts")}
                  className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full transition-all ${
                    tab === "shortcuts"
                      ? "bg-indigo-500/15 text-indigo-300 border border-indigo-500/25"
                      : "text-slate-500 hover:text-slate-300 hover:bg-white/5"
                  }`}
                >
                  <Keyboard className="w-3.5 h-3.5" /> Shortcuts
                </button>
              )}
            </div>

            {/* CONTENT */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2 custom-scrollbar">
              {tab === "tips" && help.tips.map((tip, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="flex items-start gap-3 p-3 rounded-xl bg-white/2 border border-white/5 hover:border-white/10 transition-colors"
                >
                  <span className="text-indigo-400 font-bold text-xs bg-indigo-500/10 border border-indigo-500/20 rounded-full w-5 h-5 flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <p className="text-xs text-slate-300 leading-relaxed">{tip}</p>
                </motion.div>
              ))}

              {tab === "shortcuts" && help.shortcuts?.map((sc, i) => (
                <div key={i} className="flex items-center gap-2.5 p-3 rounded-xl bg-white/2 border border-white/5">
                  <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                  <p className="text-xs text-slate-300 font-mono">{sc}</p>
                </div>
              ))}
            </div>

            {/* QUICK LINKS */}
            {help.quickLinks && (
              <div className="px-4 py-3 border-t border-white/5 shrink-0 flex flex-wrap gap-2">
                {help.quickLinks.map(link => (
                  <Link key={link.href} href={link.href} onClick={() => setOpen(false)}>
                    <button className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-indigo-600/15 hover:bg-indigo-600/25 border border-indigo-500/20 text-indigo-300 hover:text-indigo-200 transition-all cursor-pointer">
                      <BookOpen className="w-3.5 h-3.5" />
                      {link.label}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </Link>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
