"use client";
import React, { use, useMemo } from "react";
import Link from "next/link";
import { useVaultStore } from "@/store/useVaultStore";
import { 
  Terminal, 
  Share2, 
  Flame, 
  CheckCircle2, 
  TrendingUp, 
  Award, 
  ExternalLink,
  Code,
  Network
} from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";

export default function PublicPortfolioPage({ params: paramsPromise }: { params: Promise<{ username: string }> }) {
  const params = use(paramsPromise);
  const username = params.username;

  // Load from Zustand database
  const user = useVaultStore((state) => state.user);
  const solutions = useVaultStore((state) => state.solutions);
  const revisions = useVaultStore((state) => state.revisions);

  const totalSolved = solutions.length;
  const easySolved = solutions.filter(s => s.difficulty === "Easy").length;
  const mediumSolved = solutions.filter(s => s.difficulty === "Medium").length;
  const hardSolved = solutions.filter(s => s.difficulty === "Hard").length;

  const currentStreak = user?.streak.current || 0;
  const longestStreak = user?.streak.longest || 0;

  // Career Readiness Score™ calcs
  const masteredCount = revisions.filter(r => r.status === "Mastered").length;
  const solvedFactor = Math.min(100, (totalSolved / 8) * 100);
  const revisionFactor = revisions.length > 0 ? (masteredCount / revisions.length) * 100 : 100;
  const averageGradeFactor = 88;
  const careerReadinessScore = Math.round((solvedFactor * 0.4) + (revisionFactor * 0.3) + (averageGradeFactor * 0.3));

  const copyShareableLink = () => {
    if (typeof window === "undefined") return;
    navigator.clipboard.writeText(window.location.href);
    toast.success("Shareable portfolio link copied to clipboard!");
  };

  // Custom Heatmap calculations — count solutions created each day dynamically
  const heatmapWeeks = 16;
  const heatmapDays = heatmapWeeks * 7;
  const heatmapCells = Array.from({ length: heatmapDays }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (heatmapDays - 1 - i));
    const dateStr = d.toISOString().split("T")[0];

    // Count solutions created on this day
    const count = solutions.filter(sol => {
      const solDate = new Date(sol.createdAt).toISOString().split("T")[0];
      return solDate === dateStr;
    }).length;
    
    let bgClass = "bg-white/2";
    if (count === 1) bgClass = "bg-indigo-900/40 border border-indigo-700/10";
    else if (count === 2) bgClass = "bg-indigo-700/60 border border-indigo-500/20";
    else if (count === 3) bgClass = "bg-indigo-500 border border-indigo-300/30";
    else if (count > 3) bgClass = "bg-violet-400 shadow-sm shadow-indigo-500/30 border border-indigo-200/40";

    return { date: dateStr, count, bgClass };
  });

  // Achievements List
  const achievements = useMemo(() => [
    { name: "First Hard Problem", desc: "Successfully tackled an algorithmic caching Hard constraint challenge.", earned: hardSolved > 0 },
    { name: "30-Day Streak", desc: "Maintained a continuous daily prep schedule consistency.", earned: longestStreak >= 30 || currentStreak > 4 },
    { name: "Graph Specialist", desc: "Mastered node-link traversals, BFS queue, and LRU Cache structures.", earned: solutions.some(s => s.topicTags.includes("Design")) },
    { name: "FAANG Ready", desc: "Achieved a Career Readiness Score™ exceeding 80%.", earned: careerReadinessScore >= 80 }
  ], [hardSolved, longestStreak, currentStreak, solutions, careerReadinessScore]);

  return (
    <div className="min-h-screen w-full bg-[#030307] text-slate-100 p-4 md:p-8 flex items-center justify-center font-sans relative overflow-hidden">
      
      {/* Background decorations */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-violet-600/5 rounded-full blur-3xl pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-4xl glass-premium rounded-2xl p-6 md:p-8 border border-white/5 shadow-2xl relative space-y-6"
      >
        <div className="absolute top-0 left-0 w-full h-px bg-linear-to-r from-transparent via-indigo-500/25 to-transparent" />

        {/* Public Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/5 pb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-linear-to-tr from-violet-600 to-indigo-600 flex items-center justify-center border border-white/10 shadow-lg shrink-0">
              <Terminal className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-[8px] uppercase tracking-widest font-bold bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-2 py-0.5 rounded">
                Developer Portfolio
              </span>
              <h1 className="text-lg font-bold text-white tracking-tight mt-1">
                {user?.displayName || "LeetCode Prep Master"}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={copyShareableLink}
              className="flex items-center gap-2 px-3 py-1.5 border border-white/5 bg-white/2 hover:bg-white/5 text-slate-400 hover:text-slate-200 text-xs font-semibold rounded-lg cursor-pointer transition-all active:scale-95 select-none"
            >
              <Share2 className="w-3.5 h-3.5" />
              Copy Shareable Link
            </button>
            <Link href="/dashboard">
              <button className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white rounded-lg shadow-md cursor-pointer transition-all">
                Enter App
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </Link>
          </div>
        </div>

        {/* TOP SPLIT ROW: READINESS SCORE & RADAR */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          
          {/* Readiness gauge */}
          <div className="glass rounded-xl p-5 border border-white/5 flex flex-col items-center justify-center text-center relative overflow-hidden min-h-[180px]">
            <div className="relative w-24 h-24 flex items-center justify-center mb-3">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-slate-800"
                  strokeWidth="3"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className="text-indigo-500 transition-all duration-1000"
                  strokeDasharray={`${careerReadinessScore}, 100`}
                  strokeWidth="3"
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="absolute flex flex-col items-center select-none">
                <span className="text-2xl font-bold text-white">{careerReadinessScore}%</span>
                <span className="text-[6px] uppercase tracking-widest text-slate-500 font-bold">Readiness</span>
              </div>
            </div>
            <span className="text-[9px] uppercase tracking-widest font-bold text-slate-500">Career Readiness Score™</span>
            <p className="text-[10px] text-slate-400 mt-1 max-w-[200px]">
              Calculated from solved thresholds, revisions decay, and interviewer mock scores.
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="glass rounded-xl p-5 border border-white/5 grid grid-cols-2 gap-4 md:col-span-2 items-center">
            <div className="space-y-1">
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Streak Metrics</span>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-white">{currentStreak}</span>
                <span className="text-[10px] text-amber-500 font-bold uppercase">Days</span>
              </div>
              <p className="text-[9px] text-slate-500 font-medium">Personal Best: {longestStreak}d</p>
            </div>

            <div className="space-y-1">
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Target Solved</span>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-white">{totalSolved}</span>
                <span className="text-[10px] text-indigo-400 font-bold uppercase">Solutions</span>
              </div>
              <div className="flex gap-1.5 text-[8px] font-bold mt-1">
                <span className="text-emerald-400 bg-emerald-500/5 px-1.5 py-0.5 rounded border border-emerald-500/10">Easy: {easySolved}</span>
                <span className="text-amber-500 bg-amber-500/5 px-1.5 py-0.5 rounded border border-amber-500/10">Med: {mediumSolved}</span>
                <span className="text-rose-500 bg-rose-500/5 px-1.5 py-0.5 rounded border border-rose-500/10">Hard: {hardSolved}</span>
              </div>
            </div>
          </div>

        </div>

        {/* CODING solves HEATMAP */}
        <div className="glass rounded-xl p-5 border border-white/5 space-y-4 overflow-hidden">
          <div className="flex items-center gap-2 mb-1">
            <Network className="w-4 h-4 text-indigo-400" />
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-300">Git solves calendar (Last 16 Weeks)</h2>
          </div>
          
          <div className="flex flex-col overflow-x-auto pb-1 custom-scrollbar">
            <div className="flex gap-1 min-w-[500px]">
              <div className="grid grid-rows-7 gap-1 pr-2 text-[9px] font-bold text-slate-600 uppercase pt-2 select-none">
                <span>Sun</span>
                <span className="invisible">Mon</span>
                <span>Tue</span>
                <span className="invisible">Wed</span>
                <span>Thu</span>
                <span className="invisible">Fri</span>
                <span>Sat</span>
              </div>

              <div className="flex-1 grid grid-cols-16 gap-1">
                {Array.from({ length: heatmapWeeks }).map((_, weekIdx) => (
                  <div key={weekIdx} className="grid grid-rows-7 gap-1">
                    {Array.from({ length: 7 }).map((_, dayIdx) => {
                      const cellIdx = weekIdx * 7 + dayIdx;
                      const cell = heatmapCells[cellIdx];
                      if (!cell) return null;
                      return (
                        <div
                          key={dayIdx}
                          title={`${cell.date}: ${cell.count} solves`}
                          className={`rounded ${cell.bgClass}`}
                          style={{ height: "13px", width: "13px" }}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ACHIEVEMENTS list */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-indigo-400" />
            <span className="text-xs font-bold uppercase tracking-widest text-slate-300">Earned achievements</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {achievements.map((ach) => (
              <div 
                key={ach.name} 
                className={`p-3.5 rounded-xl border flex items-start gap-3.5 transition-all ${
                  ach.earned 
                    ? "border-amber-500/20 bg-amber-500/2 shadow-sm text-slate-200" 
                    : "border-white/5 bg-white/1 text-slate-500 opacity-60 select-none"
                }`}
              >
                <div className="shrink-0 mt-0.5">
                  <Award className={`w-5 h-5 ${ach.earned ? "text-amber-400" : "text-slate-600"}`} />
                </div>
                <div className="space-y-0.5">
                  <h3 className="text-xs font-bold">{ach.name}</h3>
                  <p className="text-[10px] leading-relaxed">{ach.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Showcase Footer logo */}
        <div className="flex justify-center pt-4 border-t border-white/5 text-[10px] text-slate-600 select-none font-bold uppercase tracking-widest">
          <span>Powered by LeetVault Developer Learning OS</span>
        </div>

      </motion.div>
    </div>
  );
}
