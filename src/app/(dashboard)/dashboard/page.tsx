"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useVaultStore } from "@/store/useVaultStore";
import { toast } from "sonner";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip,
  ResponsiveContainer, Cell
} from "recharts";
import {
  Flame, CheckCircle2, AlertCircle, BookOpen,
  Plus, ChevronRight, TrendingUp, Brain,
  Building2, Activity, Trophy, ArrowRight,
  Zap, Star, Target, Map, MessageCircle,
  TrendingDown, Clock, Award
} from "lucide-react";

// ─── Helpers ───────────────────────────────────────────────────────────────

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good Morning";
  if (h < 17) return "Good Afternoon";
  if (h < 21) return "Good Evening";
  return "Good Night";
}

function formatDate() {
  return new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
}

// ─── Mini Components ────────────────────────────────────────────────────────

function StatCard({ label, mobileLabel, value, sub, icon: Icon, accentClass, glowClass }: {
  label: string; mobileLabel?: string; value: string | number; sub: string;
  icon: React.ElementType; accentClass: string; glowClass: string;
}) {
  return (
    <div className="glass-premium rounded-xl p-3 sm:p-4 flex items-center justify-between relative overflow-hidden">
      <div className="space-y-0.5 sm:space-y-1 min-w-0 flex-1 pr-2">
        {/* Mobile: short label; Desktop: full label */}
        <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wide leading-tight">
          <span className="sm:hidden">{mobileLabel || label}</span>
          <span className="hidden sm:block">{label}</span>
        </p>
        <p className="text-xl sm:text-2xl font-black text-white leading-none mt-1">{value}</p>
        <p className="text-[11px] sm:text-xs text-slate-500 truncate mt-1">{sub}</p>
      </div>
      <div className={`p-2 sm:p-3 rounded-xl border relative z-10 shrink-0 ${accentClass}`}>
        <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
      </div>
      <div className={`absolute right-0 bottom-0 w-16 h-16 rounded-full blur-xl opacity-20 ${glowClass}`} />
    </div>
  );
}

// ─── Main Dashboard ─────────────────────────────────────────────────────────

export default function DashboardPage() {
  const user = useVaultStore(s => s.user);
  const solutions = useVaultStore(s => s.solutions);
  const revisions = useVaultStore(s => s.revisions);
  const collectionItems = useVaultStore(s => s.collectionItems);

  const now = Date.now();

  // Basic counts
  const totalSolved = solutions.length;
  const easySolved = solutions.filter(s => s.difficulty === "Easy").length;
  const mediumSolved = solutions.filter(s => s.difficulty === "Medium").length;
  const hardSolved = solutions.filter(s => s.difficulty === "Hard").length;
  const currentStreak = user?.streak.current || 0;
  const longestStreak = user?.streak.longest || 0;

  // Revision stats
  const overdueRevisions = revisions.filter(r => r.dueDate <= now && r.status !== "Mastered");
  const masteredCount = revisions.filter(r => r.status === "Mastered").length;

  // Track progress
  const b75Total = 75;
  const b75Solved = collectionItems.filter(i => i.collectionId === "blind-75").length;
  const b75Pct = Math.round((b75Solved / b75Total) * 100);
  const nc150Total = 150;
  const nc150Solved = collectionItems.filter(i => i.collectionId === "neetcode-150").length;
  const nc150Pct = Math.round((nc150Solved / nc150Total) * 100);

  // Career Readiness Score™
  const solvedFactor = Math.min(100, (totalSolved / 8) * 100);
  const revisionFactor = revisions.length > 0 ? (masteredCount / revisions.length) * 100 : 100;
  const averageGradeFactor = useMemo(() => {
    let total = 0, count = 0;
    revisions.forEach(r => r.history.forEach(h => {
      if (h.rating === "again") { total += 40; count++; }
      else if (h.rating === "hard") { total += 70; count++; }
      else if (h.rating === "good") { total += 85; count++; }
      else if (h.rating === "easy") { total += 98; count++; }
    }));
    if (count === 0) {
      if (solutions.length === 0) return 90;
      solutions.forEach(s => {
        const score = s.revisionStatus === "Mastered" ? 98 : s.revisionStatus === "Revised" ? 85 : s.revisionStatus === "Learning" ? 70 : 40;
        total += score; count++;
      });
    }
    return Math.round(total / count);
  }, [revisions, solutions]);

  const careerScore = Math.round((solvedFactor * 0.4) + (revisionFactor * 0.3) + (averageGradeFactor * 0.3));

  const getCompanyReady = (co: string) => {
    const sols = solutions.filter(s => s.companyTags.includes(co));
    if (sols.length === 0) return 0;
    const mastered = sols.filter(s => s.revisionStatus === "Mastered" || s.revisionStatus === "Revised").length;
    return Math.min(100, Math.round((Math.min(100, (sols.length / 3) * 100) * 0.4) + ((mastered / sols.length) * 100 * 0.3) + (careerScore * 0.3)));
  };

  const googleReady = getCompanyReady("Google");
  const amazonReady = getCompanyReady("Amazon");
  const msReady = getCompanyReady("Microsoft");
  const metaReady = getCompanyReady("Meta");

  // Weekly chart data
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    return {
      day: d.toLocaleDateString("en-US", { weekday: "short" }),
      solves: solutions.filter(s => new Date(s.createdAt).toISOString().split("T")[0] === dateStr).length,
    };
  }).reverse();

  const weekTotal = last7Days.reduce((a, d) => a + d.solves, 0);

  // Heatmap
  const heatmapWeeks = 20;
  const heatmapDays = heatmapWeeks * 7;
  const heatmapCells = Array.from({ length: heatmapDays }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (heatmapDays - 1 - i));
    const dateStr = d.toISOString().split("T")[0];
    const count = solutions.filter(s => new Date(s.createdAt).toISOString().split("T")[0] === dateStr).length;
    let bg = "bg-white/3";
    if (count === 1) bg = "bg-indigo-900/60 border border-indigo-700/20";
    else if (count === 2) bg = "bg-indigo-700/70 border border-indigo-500/25";
    else if (count === 3) bg = "bg-indigo-500 border border-indigo-300/30";
    else if (count > 3) bg = "bg-violet-400 shadow-sm shadow-violet-500/40 border border-violet-200/40";
    return { date: dateStr, count, bg };
  });

  // Revision target
  const nextRevision = useMemo(() => {
    const overdue = revisions.filter(r => r.dueDate <= now && r.status !== "Mastered").sort((a, b) => a.dueDate - b.dueDate);
    if (overdue.length > 0) return overdue[0];
    return revisions.filter(r => r.status !== "Mastered").sort((a, b) => a.dueDate - b.dueDate)[0] || null;
  }, [revisions, now]);

  const nextRevisionSol = solutions.find(s => s.id === nextRevision?.solutionId);

  // AI Recommendation
  const recommendation = useMemo(() => {
    const needRev = solutions.find(s => s.revisionStatus === "Need Revision");
    if (needRev) return { id: needRev.id, title: needRev.problemTitle, difficulty: needRev.difficulty, topic: needRev.topicTags[0] || "DSA", reason: "Overdue for revision — spaced repetition decay detected.", estimatedMin: 8 };
    const learning = solutions.find(s => s.revisionStatus === "Learning");
    if (learning) return { id: learning.id, title: learning.problemTitle, difficulty: learning.difficulty, topic: learning.topicTags[0] || "DSA", reason: "Currently in learning phase — re-attempt for better retention.", estimatedMin: 12 };
    const fallback = solutions[solutions.length - 1];
    return { id: fallback?.id || "two-sum", title: fallback?.problemTitle || "Two Sum", difficulty: fallback?.difficulty || "Easy", topic: fallback?.topicTags[0] || "Arrays", reason: "Optimize your baseline solution for time & space complexity.", estimatedMin: 8 };
  }, [solutions]);

  // Topic analysis
  const topicMap = useMemo(() => {
    const m: Record<string, number> = {};
    solutions.forEach(s => s.topicTags.forEach(t => { m[t] = (m[t] || 0) + 1; }));
    return m;
  }, [solutions]);
  const topicEntries = Object.entries(topicMap).sort((a, b) => b[1] - a[1]);
  const strongest = topicEntries[0]?.[0] || "Arrays";
  const weakest = topicEntries[topicEntries.length - 1]?.[0] || "Dynamic Programming";

  // Achievements
  const achievements = useMemo(() => {
    const list: { emoji: string; label: string }[] = [];
    if (totalSolved >= 1) list.push({ emoji: "🏅", label: "First Solution Added" });
    if (currentStreak >= 3) list.push({ emoji: "🔥", label: `${currentStreak}-Day Streak` });
    if (totalSolved >= 10) list.push({ emoji: "📚", label: "10 Problems Solved" });
    if (totalSolved >= 25) list.push({ emoji: "⚡", label: "25 Problems Solved" });
    if (masteredCount >= 5) list.push({ emoji: "🧠", label: "5 Problems Mastered" });
    if (b75Solved > 0) list.push({ emoji: "🎯", label: "Blind 75 Started" });
    if (longestStreak >= 7) list.push({ emoji: "🌟", label: "7-Day Streak Legend" });
    return list.slice(-4);
  }, [totalSolved, currentStreak, masteredCount, b75Solved, longestStreak]);

  const difficultyData = [
    { name: "Easy", count: easySolved, color: "#10b981", max: Math.max(easySolved, mediumSolved, hardSolved, 1) },
    { name: "Medium", count: mediumSolved, color: "#f59e0b", max: Math.max(easySolved, mediumSolved, hardSolved, 1) },
    { name: "Hard", count: hardSolved, color: "#ef4444", max: Math.max(easySolved, mediumSolved, hardSolved, 1) },
  ];

  const diffColor = (d: string) => d === "Easy" ? "text-emerald-400" : d === "Medium" ? "text-amber-400" : "text-rose-400";
  const diffBg = (d: string) => d === "Easy" ? "border-emerald-500/20 bg-emerald-500/8 text-emerald-400" : d === "Medium" ? "border-amber-500/20 bg-amber-500/8 text-amber-400" : "border-rose-500/20 bg-rose-500/8 text-rose-400";

  // ─── Learning Journey topics (top 5) ───────────────────────────────────────
  const CORE_TOPICS = ["Arrays", "Strings", "Trees", "Graphs", "Dynamic Programming", "Binary Search", "Linked Lists", "Stack & Queues"];
  const topicProgress = CORE_TOPICS.map(t => ({
    name: t,
    count: topicMap[t] || 0,
    pct: Math.min(100, Math.round(((topicMap[t] || 0) / 5) * 100)),
  })).sort((a, b) => b.pct - a.pct).slice(0, 6);

  const activeTrack = useVaultStore(s => s.activeCompanyTrack);
  const setActiveTrack = useVaultStore(s => s.setActiveCompanyTrack);

  return (
    <div className="space-y-6 pb-20 md:pb-0">

      {/* ═══ 1. HERO SECTION ═══════════════════════════════════════════════ */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative rounded-2xl overflow-hidden border border-white/5 p-6 md:p-8"
        style={{ background: "linear-gradient(135deg, rgba(109,40,217,0.12) 0%, rgba(79,70,229,0.08) 50%, rgba(8,6,20,0.95) 100%)" }}
      >
        {/* Ambient glow */}
        <div className="absolute top-0 left-0 w-72 h-72 bg-violet-600/8 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-600/6 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute top-0 left-0 w-full h-px bg-linear-to-r from-transparent via-indigo-500/30 to-transparent" />

        <div className="relative">
          {/* ── Greeting text (always visible) ── */}
          <div className="space-y-1 mb-4">
            <p className="text-xs font-semibold text-indigo-400 uppercase tracking-widest">{formatDate()}</p>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-white">
              {getGreeting()},&nbsp;
              <span className="text-transparent bg-clip-text bg-linear-to-r from-violet-400 to-indigo-400">
                {user?.displayName?.split(" ")[0] || "Developer"}
              </span> 👋
            </h1>
            <p className="text-sm text-slate-400">Your interview prep summary for today.</p>
          </div>

          {/* ── MOBILE: clean 2-item row ── */}
          <div className="flex sm:hidden items-stretch gap-3 mt-1">
            {/* Career score badge */}
            <div className="flex items-center gap-2.5 bg-white/4 border border-white/8 rounded-xl px-3 py-2.5 shrink-0">
              <div className="relative w-10 h-10 shrink-0">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                  <path strokeWidth="3.5" stroke="rgba(255,255,255,0.06)" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                  <path strokeDasharray={`${careerScore}, 100`} strokeWidth="3.5" strokeLinecap="round" stroke="#6366f1" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-[11px] font-black text-white">{careerScore}%</span>
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-white leading-tight">{careerScore < 50 ? "Building" : careerScore < 75 ? "Improving" : "Strong"}</p>
                <p className="text-[10px] text-slate-500 leading-tight">Career Ready</p>
              </div>
            </div>

            {/* Full-width Start Session CTA */}
            <Link href={`/problems/${recommendation.id}`} className="flex-1">
              <button className="w-full h-full flex items-center justify-center gap-2 px-4 py-2.5 bg-linear-to-r from-violet-600 to-indigo-600 text-sm font-bold text-white rounded-xl shadow-md shadow-indigo-600/20 cursor-pointer active:scale-95 transition-all">
                <Zap className="w-4 h-4 shrink-0" />
                <span>Start Session</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </Link>
          </div>

          {/* ── DESKTOP/TABLET: full quick-stats row ── */}
          <div className="hidden sm:flex items-center gap-3 flex-wrap">
            {/* Career Ring */}
            <div className="flex items-center gap-3 glass-premium rounded-xl px-4 py-3 border border-white/5">
              <div className="relative w-14 h-14 shrink-0">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                  <path className="text-white/5" strokeWidth="3.5" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                  <path className="text-indigo-500 transition-all duration-1000" strokeDasharray={`${careerScore}, 100`} strokeWidth="3.5" strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-sm font-black text-white">{careerScore}%</span>
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-white">Readiness</p>
                <p className="text-xs text-slate-500">Career Score™</p>
              </div>
            </div>

            {/* Today's Mission */}
            <div className="glass-premium rounded-xl px-4 py-3 border border-white/5 min-w-[160px]">
              <p className="text-[10px] font-bold text-violet-400 uppercase tracking-widest mb-1">Today&apos;s Mission</p>
              <p className="text-sm font-bold text-white truncate">{recommendation.title}</p>
              <p className={`text-xs font-semibold mt-0.5 ${diffColor(recommendation.difficulty)}`}>{recommendation.difficulty} · {recommendation.topic}</p>
            </div>

            {/* Next revision */}
            {nextRevision && (
              <div className="glass-premium rounded-xl px-4 py-3 border border-white/5 min-w-[150px]">
                <p className="text-[10px] font-bold text-rose-400 uppercase tracking-widest mb-1">Next Revision</p>
                <p className="text-sm font-bold text-white truncate">{nextRevisionSol?.problemTitle || "—"}</p>
                <p className="text-xs text-slate-500 mt-0.5">{nextRevision.dueDate <= now ? "Overdue" : `Due in ${Math.ceil((nextRevision.dueDate - now) / 3600000)}h`}</p>
              </div>
            )}

            {/* Start Session CTA */}
            <Link href={`/problems/${recommendation.id}`}>
              <button className="flex items-center gap-2 px-5 py-3 bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-sm font-bold text-white rounded-xl shadow-lg shadow-indigo-600/25 cursor-pointer active:scale-95 transition-all shrink-0">
                <Zap className="w-4 h-4" />Start Session<ArrowRight className="w-4 h-4" />
              </button>
            </Link>
          </div>
        </div>
      </motion.div>

      {/* ═══ 2. STAT CARDS ROW ══════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Active Streak" mobileLabel="Streak" value={`${currentStreak}d`} sub={`Best: ${longestStreak}d`} icon={Flame} accentClass="bg-amber-500/10 border-amber-500/20 text-amber-400" glowClass="bg-amber-500" />
        <StatCard label="Problems Solved" mobileLabel="Solved" value={totalSolved} sub={`E:${easySolved} M:${mediumSolved} H:${hardSolved}`} icon={CheckCircle2} accentClass="bg-indigo-500/10 border-indigo-500/20 text-indigo-400" glowClass="bg-indigo-500" />
        <StatCard label="SRS Overdue" mobileLabel="Overdue" value={overdueRevisions.length} sub={`${masteredCount} mastered`} icon={AlertCircle} accentClass="bg-rose-500/10 border-rose-500/20 text-rose-400" glowClass="bg-rose-500" />
        <StatCard label="This Week" mobileLabel="This Week" value={weekTotal} sub="solves in 7 days" icon={TrendingUp} accentClass="bg-emerald-500/10 border-emerald-500/20 text-emerald-400" glowClass="bg-emerald-500" />
      </div>


      {/* ═══ 3. CAREER READINESS + TODAY'S MISSION ══════════════════════ */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 sm:gap-6">
        {/* Career Readiness — full mobile, 3/5 on md+ */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="glass-premium rounded-2xl p-5 sm:p-6 border border-white/5 md:col-span-3 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-px bg-linear-to-r from-transparent via-indigo-500/25 to-transparent" />
          <div className="absolute top-4 right-4 w-32 h-32 bg-indigo-600/5 rounded-full blur-2xl" />

          <div className="flex items-start justify-between mb-5">
            <div>
              <p className="text-xs font-bold text-indigo-400 uppercase tracking-widest">Signature Metric</p>
              <h2 className="text-base font-black text-white mt-0.5">Career Readiness Score™</h2>
              <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">Aggregated from solved volume, SRS mastery consistency, and review grade average.</p>
            </div>
            <div className="shrink-0 relative w-28 h-28">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <path className="text-white/5" strokeWidth="2.5" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                <path
                  className="transition-all duration-1000"
                  strokeDasharray={`${careerScore}, 100`}
                  strokeWidth="2.5" strokeLinecap="round"
                  stroke={careerScore >= 70 ? "#6366f1" : careerScore >= 40 ? "#f59e0b" : "#ef4444"}
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-black text-white">{careerScore}</span>
                <span className="text-[10px] text-slate-500 font-bold uppercase">/ 100</span>
              </div>
            </div>
          </div>

          {/* Company breakdown */}
          <div className="space-y-3 border-t border-white/5 pt-4">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Company Readiness</p>
            {[
              { name: "Google", score: googleReady, color: "bg-emerald-500" },
              { name: "Amazon", score: amazonReady, color: "bg-amber-500" },
              { name: "Microsoft", score: msReady, color: "bg-indigo-500" },
              { name: "Meta", score: metaReady, color: "bg-rose-500" },
            ].map(co => (
              <div key={co.name} className="flex items-center gap-3">
                <span className="text-xs font-semibold text-slate-400 w-20 shrink-0">{co.name}</span>
                <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${co.score}%` }}
                    transition={{ duration: 0.8, delay: 0.2 }}
                    className={`h-full rounded-full ${co.color}`}
                  />
                </div>
                <span className="text-xs font-bold text-slate-300 w-8 text-right shrink-0">{co.score}%</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Today's Mission — full width on mobile, 2/5 on md+ */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-premium rounded-2xl p-5 sm:p-6 border border-white/5 md:col-span-2 flex flex-col justify-between relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-px bg-linear-to-r from-transparent via-violet-500/25 to-transparent" />
          <div className="absolute bottom-0 right-0 w-28 h-28 bg-violet-600/8 rounded-full blur-2xl" />

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-violet-500/15 border border-violet-500/25 flex items-center justify-center">
                <Target className="w-3.5 h-3.5 text-violet-400" />
              </div>
              <p className="text-xs font-bold text-violet-400 uppercase tracking-widest">Today&apos;s Mission</p>
            </div>

            <div className="p-4 rounded-xl bg-white/2 border border-white/5 space-y-2">
              <h3 className="text-lg font-black text-white leading-snug">{recommendation.title}</h3>
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${diffBg(recommendation.difficulty)}`}>
                  {recommendation.difficulty}
                </span>
                <span className="text-xs text-slate-500 font-semibold">{recommendation.topic}</span>
                <span className="flex items-center gap-1 text-xs text-slate-500">
                  <Clock className="w-3 h-3" /> ~{recommendation.estimatedMin} min
                </span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">{recommendation.reason}</p>
            </div>
          </div>

          <Link href={`/problems/${recommendation.id}`} className="block mt-4">
            <button className="w-full flex items-center justify-center gap-2 py-3 bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-sm font-bold text-white rounded-xl shadow-md shadow-indigo-600/20 cursor-pointer active:scale-95 transition-all">
              <Zap className="w-4 h-4" />
              Start Solving
              <ArrowRight className="w-4 h-4" />
            </button>
          </Link>
        </motion.div>
      </div>

      {/* ═══ 4. HEATMAP ═════════════════════════════════════════════════════ */}
      <div className="glass-premium rounded-2xl p-5 border border-white/5 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-px bg-linear-to-r from-transparent via-violet-500/10 to-transparent" />

        {/* Heatmap header + streak stats */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-400" />
            <h2 className="text-sm font-bold text-slate-200">Coding Activity Heatmap</h2>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-slate-400">
            <span className="flex items-center gap-1.5"><Flame className="w-3.5 h-3.5 text-amber-400" /> Streak: <span className="text-white">{currentStreak}d</span></span>
            <span className="flex items-center gap-1.5"><Star className="w-3.5 h-3.5 text-violet-400" /> Best: <span className="text-white">{longestStreak}d</span></span>
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" /> Total: <span className="text-white">{totalSolved}</span></span>
          </div>
        </div>

        <div className="overflow-x-auto custom-scrollbar pb-2">
          <div className="flex gap-1 min-w-[640px]">
            <div className="grid grid-rows-7 gap-1 pr-2 text-[10px] font-bold text-slate-600 uppercase pt-2 select-none shrink-0">
              <span>Sun</span><span className="invisible">M</span><span>Tue</span><span className="invisible">W</span><span>Thu</span><span className="invisible">F</span><span>Sat</span>
            </div>
            <div className="flex gap-1 flex-1">
              {Array.from({ length: heatmapWeeks }).map((_, wi) => (
                <div key={wi} className="grid grid-rows-7 gap-1">
                  {Array.from({ length: 7 }).map((_, di) => {
                    const cell = heatmapCells[wi * 7 + di];
                    if (!cell) return null;
                    return <div key={di} title={`${cell.date}: ${cell.count} solve${cell.count !== 1 ? "s" : ""}`} className={`heatmap-cell rounded cursor-pointer ${cell.bg}`} style={{ width: 15, height: 15 }} />;
                  })}
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-end gap-1.5 mt-3 text-xs text-slate-500">
            <span>Less</span>
            {["bg-white/3", "bg-indigo-900/60", "bg-indigo-700/70", "bg-indigo-500", "bg-violet-400"].map(c => <div key={c} className={`w-3.5 h-3.5 rounded ${c}`} />)}
            <span>More</span>
          </div>
        </div>
      </div>

      {/* ═══ 5. CHARTS + LEARNING JOURNEY + ACHIEVEMENTS ══════════════════ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">

        {/* Difficulty stacked bars */}
        <div className="glass-premium rounded-2xl p-5 border border-white/5">
          <h3 className="text-sm font-bold text-slate-200 mb-4">Difficulty Breakdown</h3>
          <div className="space-y-3">
            {difficultyData.map(d => (
              <div key={d.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-400">{d.name}</span>
                  <span className="font-black" style={{ color: d.color }}>{d.count}</span>
                </div>
                <div className="w-full h-3 bg-white/4 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${d.max > 0 ? Math.max(4, (d.count / d.max) * 100) : 4}%` }}
                    transition={{ duration: 0.7, delay: 0.2 }}
                    className="h-full rounded-full"
                    style={{ background: d.color }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Weekly bar chart below */}
          <div className="mt-5 pt-4 border-t border-white/5">
            <p className="text-xs font-bold text-slate-400 mb-3">Weekly Solves</p>
            <div className="h-28">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={last7Days}>
                  <XAxis dataKey="day" stroke="#475569" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#475569" fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} width={20} />
                  <RechartsTooltip contentStyle={{ background: "#0f0f19", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "8px", fontSize: "11px" }} itemStyle={{ color: "#f8fafc" }} />
                  <Bar dataKey="solves" radius={[4, 4, 0, 0]} barSize={18}>
                    {last7Days.map((entry, index) => (
                      <Cell key={index} fill={entry.solves > 0 ? "#6366f1" : "rgba(255,255,255,0.04)"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Learning Journey */}
        <div className="glass-premium rounded-2xl p-5 border border-white/5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Map className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-slate-200">Learning Journey</h3>
            </div>
            <Link href="/learning-map">
              <button className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors">
                Full Map <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </Link>
          </div>
          <div className="space-y-3">
            {topicProgress.map(t => (
              <div key={t.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-300">{t.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500">{t.count} solved</span>
                    {t.pct >= 80 ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> :
                     t.pct === 0 ? <span className="text-slate-600 text-[10px]">—</span> :
                     t.pct < 30 ? <AlertCircle className="w-3.5 h-3.5 text-amber-400" /> : null}
                  </div>
                </div>
                <div className="w-full h-2 bg-white/4 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(t.pct > 0 ? 3 : 0, t.pct)}%` }}
                    transition={{ duration: 0.6, delay: 0.15 }}
                    className={`h-full rounded-full ${t.pct >= 80 ? "bg-emerald-500" : t.pct >= 50 ? "bg-indigo-500" : t.pct >= 20 ? "bg-amber-500" : "bg-rose-600"}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Achievements + AI Coach — spans 2 cols on tablet so it fills the row */}
        <div className="space-y-4 sm:col-span-2 lg:col-span-1">
          {/* Achievements */}
          <div className="glass-premium rounded-2xl p-5 border border-white/5">
            <div className="flex items-center gap-2 mb-4">
              <Trophy className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-bold text-slate-200">Achievements</h3>
            </div>
            {achievements.length > 0 ? (
              <div className="space-y-2">
                {achievements.map((a, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.06 }}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-white/2 border border-white/5"
                  >
                    <span className="text-lg leading-none">{a.emoji}</span>
                    <span className="text-xs font-semibold text-slate-200">{a.label}</span>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 border border-dashed border-white/8 rounded-xl">
                <Award className="w-8 h-8 text-slate-700 mx-auto mb-2" />
                <p className="text-xs text-slate-500 font-semibold">Solve problems to earn achievements!</p>
              </div>
            )}
          </div>

          {/* AI Coach Preview */}
          <div className="glass-premium rounded-2xl p-5 border border-white/5 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-px bg-linear-to-r from-transparent via-violet-500/20 to-transparent" />
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-full bg-linear-to-tr from-violet-600 to-indigo-600 flex items-center justify-center">
                <Brain className="w-3.5 h-3.5 text-white" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">AI Coach</p>
                <p className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />Online</p>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed bg-white/2 border border-white/5 rounded-xl px-3 py-2.5">
              {overdueRevisions.length > 0
                ? `⚠️ You have ${overdueRevisions.length} overdue revision${overdueRevisions.length > 1 ? "s" : ""}. Your weakest topic this week is **${weakest}**.`
                : `✅ Revision queue clear! Strongest topic: **${strongest}**. Focus on **${weakest}** next.`}
            </p>
            <button
              onClick={() => {
                // Trigger FAB chat — dispatch a custom event
                document.dispatchEvent(new CustomEvent("leetvault:open-chat"));
              }}
              className="w-full mt-3 flex items-center justify-center gap-2 py-2 rounded-xl border border-violet-500/20 bg-violet-500/5 hover:bg-violet-500/10 text-violet-300 text-xs font-semibold transition-all cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Chat with LeetBot
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ═══ 6. PREPARATION TRACKS + WEEKLY REPORT ═══════════════════════ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">

        {/* Blind 75 card */}
        <div className="glass-premium rounded-2xl p-5 border border-white/5 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-px bg-linear-to-r from-transparent via-violet-500/15 to-transparent" />
          <div className="flex items-start justify-between mb-3">
            <div>
              <span className="text-[10px] font-bold text-violet-400 uppercase tracking-widest">Study Track</span>
              <h3 className="text-base font-black text-white mt-0.5">Blind 75</h3>
              <p className="text-xs text-slate-500">Essential LeetCode problems</p>
            </div>
            <span className="text-2xl font-black text-violet-400">{b75Pct}%</span>
          </div>
          <div className="w-full h-2.5 bg-white/4 rounded-full overflow-hidden mb-2">
            <motion.div initial={{ width: 0 }} animate={{ width: `${Math.max(b75Pct > 0 ? 3 : 0, b75Pct)}%` }} transition={{ duration: 0.8 }} className="h-full bg-linear-to-r from-violet-600 to-indigo-600 rounded-full" />
          </div>
          <p className="text-xs text-slate-500 mb-4">{b75Solved} / {b75Total} solved</p>
          <Link href="/collections">
            <button className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-violet-500/20 bg-violet-500/5 hover:bg-violet-500/10 text-violet-300 text-xs font-bold transition-all cursor-pointer">
              Continue <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </Link>
        </div>

        {/* NeetCode 150 card */}
        <div className="glass-premium rounded-2xl p-5 border border-white/5 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-px bg-linear-to-r from-transparent via-indigo-500/15 to-transparent" />
          <div className="flex items-start justify-between mb-3">
            <div>
              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Study Track</span>
              <h3 className="text-base font-black text-white mt-0.5">NeetCode 150</h3>
              <p className="text-xs text-slate-500">Comprehensive FAANG prep</p>
            </div>
            <span className="text-2xl font-black text-indigo-400">{nc150Pct}%</span>
          </div>
          <div className="w-full h-2.5 bg-white/4 rounded-full overflow-hidden mb-2">
            <motion.div initial={{ width: 0 }} animate={{ width: `${Math.max(nc150Pct > 0 ? 3 : 0, nc150Pct)}%` }} transition={{ duration: 0.8 }} className="h-full bg-linear-to-r from-indigo-500 to-emerald-500 rounded-full" />
          </div>
          <p className="text-xs text-slate-500 mb-4">{nc150Solved} / {nc150Total} solved</p>
          <Link href="/collections">
            <button className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-indigo-500/20 bg-indigo-500/5 hover:bg-indigo-500/10 text-indigo-300 text-xs font-bold transition-all cursor-pointer">
              Continue <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </Link>
        </div>

        {/* Weekly AI Report */}
        <div className="glass-premium rounded-2xl p-5 border border-white/5 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-px bg-linear-to-r from-transparent via-emerald-500/15 to-transparent" />
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-200">Weekly AI Report</h3>
          </div>
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { label: "Solved", value: weekTotal, color: "text-indigo-400" },
                { label: "Streak", value: `${currentStreak}d`, color: "text-amber-400" },
                { label: "Mastered", value: masteredCount, color: "text-emerald-400" },
              ].map(s => (
                <div key={s.label} className="bg-white/2 rounded-xl py-2.5 border border-white/5">
                  <p className={`text-lg font-black ${s.color}`}>{s.value}</p>
                  <p className="text-[10px] text-slate-500 font-semibold uppercase">{s.label}</p>
                </div>
              ))}
            </div>
            <div className="space-y-2 border-t border-white/5 pt-3">
              <div className="flex items-center gap-2 text-xs"><TrendingUp className="w-3.5 h-3.5 text-emerald-400 shrink-0" /><span className="text-slate-400">Strongest: <span className="text-slate-200 font-semibold">{strongest}</span></span></div>
              <div className="flex items-center gap-2 text-xs"><TrendingDown className="w-3.5 h-3.5 text-rose-400 shrink-0" /><span className="text-slate-400">Needs work: <span className="text-slate-200 font-semibold">{weakest}</span></span></div>
              <div className="flex items-center gap-2 text-xs"><Brain className="w-3.5 h-3.5 text-violet-400 shrink-0" /><span className="text-slate-400">Recommended: <span className="text-slate-200 font-semibold">{recommendation.title}</span></span></div>
            </div>
          </div>
          <Link href="/analytics">
            <button className="w-full mt-3 flex items-center justify-center gap-2 py-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10 text-emerald-300 text-xs font-bold transition-all cursor-pointer">
              Full Analytics <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </Link>
        </div>
      </div>

      {/* ═══ 7. COMPANY TRACK BANNER ════════════════════════════════════════ */}
      <div className="glass-premium rounded-2xl p-5 border border-indigo-500/10 flex flex-col md:flex-row items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest">Interview Prep Mode</span>
            <h3 className="text-sm font-bold text-white mt-0.5">Company-Specific Study Track</h3>
            <p className="text-xs text-slate-400 mt-0.5">Target a company to filter problems, track readiness, and get tailored AI recommendations.</p>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap shrink-0">
          {(["All", "Google", "Amazon", "Microsoft", "Meta"] as const).map(co => {
            const isSel = activeTrack === co;
            return (
              <button
                key={co}
                onClick={() => { setActiveTrack(co as any); toast.success(`Track: ${co}`); }}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg border uppercase tracking-wider cursor-pointer active:scale-95 transition-all ${isSel ? "border-indigo-500 bg-indigo-500/20 text-white" : "border-white/5 bg-white/2 text-slate-400 hover:text-slate-200 hover:border-white/10"}`}
              >
                {co}
              </button>
            );
          })}
        </div>
      </div>

    </div>
  );
}
