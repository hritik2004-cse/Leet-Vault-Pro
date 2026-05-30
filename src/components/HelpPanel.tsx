"use client";

import React, { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { X, Keyboard, ChevronRight, Lightbulb, BookOpen, Zap } from "lucide-react";
import { usePathname } from "next/navigation";
import Link from "next/link";

interface PageHelp { title: string; emoji: string; description: string; tips: string[]; shortcuts?: string[]; quickLinks?: { label: string; href: string }[]; }

const PAGE_HELP: Record<string, PageHelp> = {
  "/dashboard": { title: "Dashboard", emoji: "🏠", description: "Your command center — Career Readiness, heatmap, and AI recommendations.", tips: ["Career Readiness™ combines solved count, revision mastery, and review grades.", "The heatmap shows 16 weeks of activity. Dark purple = most active day.", "The AI Recommendation updates daily based on your SRS decay.", "Weekly chart shows real solves — add solutions to see it fill up!", "Company Readiness auto-calculates from company-tagged problems."], shortcuts: ["Ctrl+K — Command Palette", "+ FAB — Quick Add Solution", "Streak resets if you miss a day"], quickLinks: [{ label: "Add Solution", href: "/problems/new" }, { label: "Start Revising", href: "/revision" }] },
  "/problems": { title: "Problems Catalog", emoji: "📚", description: "Your personal library of all solved problems.", tips: ["Filter by Difficulty, Topic, Language, or Company Tag.", "Click any card to open the full solution workspace with AI review.", "Use Grid/List toggle to switch between views.", "Stars ⭐ mark favorites for quick pre-interview review.", "Duplicate a solution to create an optimized variant."], shortcuts: ["Ctrl+K — Search any problem instantly"], quickLinks: [{ label: "Add New Solution", href: "/problems/new" }] },
  "/revision": { title: "SRS Revision", emoji: "🧠", description: "Spaced Repetition — scientific scheduling for long-term memory.", tips: ["SM-2 algorithm: 'Easy' → longer gap, 'Again' → review tomorrow.", "Red = overdue. Yellow = due today. Green = mastered.", "Clear your queue daily — skipping causes exponential backlog.", "'Easy' rating moves a problem to 16+ day intervals.", "Be honest — rating 'Easy' when unsure hurts retention."], shortcuts: ["1=Again  2=Hard  3=Good  4=Easy"], quickLinks: [{ label: "Add Problems", href: "/problems/new" }] },
  "/collections": { title: "Curated Tracks", emoji: "🗂️", description: "Blind 75, NeetCode 150, and custom study folders.", tips: ["Solved problems auto-highlight green in Blind 75 / NeetCode 150.", "Click the → arrow to jump directly to your solution.", "'Auto-link All' connects all saved solutions to a folder.", "Create custom folders (e.g., 'Google Prep') for themed study.", "Progress bars update automatically when you add new solutions."], quickLinks: [{ label: "Add Solution", href: "/problems/new" }, { label: "View Problems", href: "/problems" }] },
  "/analytics": { title: "Deep Analytics", emoji: "📊", description: "Skill radar, topic breakdown, difficulty, and SRS mastery trends.", tips: ["Radar Chart shows strength across 8 DSA domains — aim for balance.", "Difficulty Pie updates in real-time as you log new solutions.", "SRS Mastery Trend tracks weekly mastery from actual review history.", "Strongest/Weakest cards drive AI chatbot recommendations.", "Share Analytics with recruiters to show consistent practice."], quickLinks: [{ label: "Add Solutions", href: "/problems/new" }] },
  "/interviews": { title: "Interview Log", emoji: "🏢", description: "Track mock interviews, company applications, and readiness.", tips: ["Log every mock — AI calculates readiness from grades.", "Company-specific sessions boost your readiness metrics on the dashboard.", "Include what went wrong — they become AI training data.", "Track Communication Score separately from Technical Score.", "Review past sessions before a real interview for patterns."], quickLinks: [{ label: "View Dashboard", href: "/dashboard" }] },
  "/learning-map": { title: "Learning Map", emoji: "🗺️", description: "Visual dependency graph showing how DSA topics connect.", tips: ["Green = Mastered, Yellow = Learning, Red = Weak, Gray = Not started.", "Click any node to see which vault problems belong to it.", "Follow arrows — master Arrays before Sliding Window.", "The graph updates in real-time as you add problems.", "Use as a study roadmap — start from foundational nodes."], quickLinks: [{ label: "Solve Weak Topics", href: "/problems" }] },
  "/notifications": { title: "Notifications", emoji: "🔔", description: "Revision reminders, achievements, weekly reports, and updates.", tips: ["Red = overdue revisions — tackle first to avoid memory decay.", "Achievements unlock automatically as you hit milestones.", "Weekly AI reports summarize your previous week's progress.", "Click any notification to navigate to the relevant page.", "Keep your queue clean by reviewing regularly."], quickLinks: [{ label: "Start Revising", href: "/revision" }, { label: "Dashboard", href: "/dashboard" }] },
};

const DEFAULT_HELP: PageHelp = { title: "LeetVault Pro", emoji: "💡", description: "A premium developer learning platform for coding interview mastery.", tips: ["Use the sidebar to navigate between all major features.", "Press Ctrl+K anywhere to open the Command Palette.", "The + FAB (bottom right) opens Chat, Feedback, Help, and Quick Add.", "Career Readiness Score updates live as you solve and revise.", "Share your /portfolio page with recruiters."], shortcuts: ["Ctrl+K — Command Palette"], quickLinks: [{ label: "Dashboard", href: "/dashboard" }] };

export function HelpPanel({ onClose }: { onClose: () => void }) {
  const pathname = usePathname();
  const [tab, setTab] = useState<"tips" | "shortcuts">("tips");
  const help = useMemo(() => { if (PAGE_HELP[pathname]) return PAGE_HELP[pathname]; const match = Object.keys(PAGE_HELP).find(k => pathname.startsWith(k) && k !== "/"); return match ? PAGE_HELP[match] : DEFAULT_HELP; }, [pathname]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className="w-[340px] max-w-[calc(100vw-24px)] max-h-[480px] flex flex-col rounded-2xl shadow-2xl shadow-black/50 border border-white/8 overflow-hidden"
      style={{ background: "linear-gradient(145deg, rgba(13,10,28,0.98) 0%, rgba(9,8,22,0.98) 100%)" }}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="text-xl leading-none">{help.emoji}</span>
          <div>
            <p className="text-sm font-bold text-white">{help.title}</p>
            <p className="text-xs text-indigo-400 font-semibold uppercase tracking-wide">Help & Tips</p>
          </div>
        </div>
        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/5 text-slate-500 hover:text-slate-300 transition-colors"><X className="w-4 h-4" /></button>
      </div>

      <p className="px-4 py-3 text-xs text-slate-400 border-b border-white/5 leading-relaxed shrink-0">{help.description}</p>

      <div className="flex px-4 pt-3 gap-1.5 shrink-0">
        <button onClick={() => setTab("tips")} className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full transition-all ${tab === "tips" ? "bg-indigo-500/15 text-indigo-300 border border-indigo-500/25" : "text-slate-500 hover:text-slate-300 hover:bg-white/5"}`}>
          <Lightbulb className="w-3.5 h-3.5" /> Tips
        </button>
        {help.shortcuts && (
          <button onClick={() => setTab("shortcuts")} className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full transition-all ${tab === "shortcuts" ? "bg-indigo-500/15 text-indigo-300 border border-indigo-500/25" : "text-slate-500 hover:text-slate-300 hover:bg-white/5"}`}>
            <Keyboard className="w-3.5 h-3.5" /> Shortcuts
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2 custom-scrollbar">
        {tab === "tips" && help.tips.map((tip, i) => (
          <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className="flex items-start gap-3 p-3 rounded-xl bg-white/2 border border-white/5 hover:border-white/10 transition-colors">
            <span className="text-indigo-400 font-bold text-xs bg-indigo-500/10 border border-indigo-500/20 rounded-full w-5 h-5 flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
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

      {help.quickLinks && (
        <div className="px-4 py-3 border-t border-white/5 shrink-0 flex flex-wrap gap-2">
          {help.quickLinks.map(link => (
            <Link key={link.href} href={link.href} onClick={onClose}>
              <button className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-indigo-600/15 hover:bg-indigo-600/25 border border-indigo-500/20 text-indigo-300 hover:text-indigo-200 transition-all cursor-pointer">
                <BookOpen className="w-3.5 h-3.5" />{link.label}<ChevronRight className="w-3.5 h-3.5" />
              </button>
            </Link>
          ))}
        </div>
      )}
    </motion.div>
  );
}
