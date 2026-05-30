"use client";

import React, { useState, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useVaultStore } from "@/store/useVaultStore";
import { updateSolutionAction, deleteSolutionAction, addSolutionAction } from "@/actions/solution-actions";
import { toast } from "sonner";
import {
  Search, Trash2, Copy, Star, BookOpen, ExternalLink,
  Plus, Grid, List, SlidersHorizontal, Columns,
  Clock, Brain, Building2, Zap, TrendingUp, ChevronRight,
  CheckCircle2, AlertCircle, BookMarked, Target, ArrowRight,
  SortAsc, X, LayoutGrid, Filter
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────
type ViewMode = "grid" | "list" | "kanban";
type SortKey = "recent" | "revised" | "difficulty_asc" | "difficulty_desc" | "title";

const KANBAN_COLS = [
  { id: "Need Revision", label: "Need Revision", icon: AlertCircle, color: "border-rose-500/30 bg-rose-500/4", dot: "bg-rose-500", text: "text-rose-400" },
  { id: "Learning", label: "Learning", icon: Brain, color: "border-amber-500/30 bg-amber-500/4", dot: "bg-amber-500", text: "text-amber-400" },
  { id: "Revised", label: "Revised", icon: BookMarked, color: "border-indigo-500/30 bg-indigo-500/4", dot: "bg-indigo-500", text: "text-indigo-400" },
  { id: "Mastered", label: "Mastered", icon: CheckCircle2, color: "border-emerald-500/30 bg-emerald-500/4", dot: "bg-emerald-500", text: "text-emerald-400" },
];

// ─── Helper ───────────────────────────────────────────────────────────────────
function timeAgo(ts: number) {
  const diff = Date.now() - ts;
  const d = Math.floor(diff / 86400000);
  if (d === 0) return "today";
  if (d === 1) return "1d ago";
  if (d < 30) return `${d}d ago`;
  const m = Math.floor(d / 30);
  return `${m}mo ago`;
}

function diffStyle(d: string) {
  if (d === "Easy") return { badge: "border-emerald-500/25 text-emerald-400 bg-emerald-500/8", dot: "bg-emerald-500" };
  if (d === "Medium") return { badge: "border-amber-500/25 text-amber-400 bg-amber-500/8", dot: "bg-amber-500" };
  return { badge: "border-rose-500/25 text-rose-400 bg-rose-500/8", dot: "bg-rose-500" };
}

function revStyle(r: string) {
  if (r === "Mastered") return "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
  if (r === "Revised") return "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20";
  if (r === "Learning") return "bg-amber-500/10 text-amber-400 border border-amber-500/20";
  return "bg-rose-500/10 text-rose-400 border border-rose-500/20";
}

function revEmoji(r: string) {
  if (r === "Mastered") return "🟢";
  if (r === "Revised") return "🔵";
  if (r === "Learning") return "🟡";
  return "🔴";
}

// ─── Problem Card ─────────────────────────────────────────────────────────────
function ProblemCard({ sol, onFav, onDelete, onDuplicate }: {
  sol: any; onFav: () => void; onDelete: () => void; onDuplicate: () => void;
}) {
  const ds = diffStyle(sol.difficulty);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      className="glass-premium rounded-xl border border-white/5 hover:border-white/10 transition-all hover:-translate-y-0.5 relative group overflow-hidden flex flex-col"
    >
      {/* Accent top line — color by difficulty */}
      <div className={`absolute top-0 left-0 w-full h-[2px] ${sol.difficulty === "Easy" ? "bg-emerald-500/40" : sol.difficulty === "Medium" ? "bg-amber-500/40" : "bg-rose-500/40"}`} />

      <div className="p-4 flex flex-col flex-1 gap-3">
        {/* Row 1: Difficulty + Number + Favorite */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`text-[10px] font-bold px-2 py-0.5 border rounded-full uppercase tracking-wider ${ds.badge}`}>
              {sol.difficulty}
            </span>
            <span className="text-[10px] text-slate-600 font-bold">#{sol.problemNumber}</span>
          </div>
          <button onClick={onFav} className={`p-1.5 rounded-lg hover:bg-white/5 cursor-pointer transition-colors ${sol.favoriteStatus ? "text-amber-400" : "text-slate-600 hover:text-slate-400"}`}>
            <Star className={`w-3.5 h-3.5 ${sol.favoriteStatus ? "fill-amber-400" : ""}`} />
          </button>
        </div>

        {/* Row 2: Title */}
        <div>
          <h3 className="text-sm font-bold text-slate-100 group-hover:text-indigo-400 transition-colors line-clamp-1 leading-snug">
            {sol.problemTitle}
          </h3>
          <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-500">
            <span className="font-semibold text-slate-400">{sol.programmingLanguage}</span>
            <span>•</span>
            <code className="text-indigo-300/80">{sol.timeComplexity}</code>
            <span>•</span>
            <code className="text-indigo-300/80">{sol.spaceComplexity}</code>
          </div>
        </div>

        {/* Row 3: Topic tags */}
        <div className="flex flex-wrap gap-1">
          {sol.topicTags.slice(0, 3).map((t: string) => (
            <span key={t} className="text-[9px] font-semibold px-2 py-0.5 rounded-full bg-white/3 border border-white/5 text-slate-400">{t}</span>
          ))}
          {sol.topicTags.length > 3 && (
            <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full bg-white/3 border border-white/5 text-slate-500">+{sol.topicTags.length - 3}</span>
          )}
        </div>

        {/* Row 4: Company tags */}
        {sol.companyTags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {sol.companyTags.slice(0, 3).map((c: string) => (
              <span key={c} className="flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-full border border-indigo-500/20 bg-indigo-500/5 text-indigo-400">
                <Building2 className="w-2.5 h-2.5" />{c}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 pb-4 pt-2 border-t border-white/5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${revStyle(sol.revisionStatus)}`}>
            {revEmoji(sol.revisionStatus)} {sol.revisionStatus}
          </span>
          <span className="text-[10px] text-slate-600 flex items-center gap-1 shrink-0">
            <Clock className="w-3 h-3" />{timeAgo(sol.createdAt)}
          </span>
        </div>
        <div className="flex items-center gap-1 opacity-50 group-hover:opacity-100 transition-opacity shrink-0">
          <button onClick={onDuplicate} title="Duplicate" className="p-1.5 rounded-lg hover:bg-white/5 text-slate-500 hover:text-slate-300 cursor-pointer"><Copy className="w-3.5 h-3.5" /></button>
          <button onClick={onDelete} title="Delete" className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-500 hover:text-rose-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
          <Link href={`/problems/${sol.id}`}>
            <button className="p-1.5 rounded-lg hover:bg-indigo-500/10 text-indigo-400 hover:text-indigo-300 cursor-pointer"><ExternalLink className="w-3.5 h-3.5" /></button>
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function ProblemsCatalogPage() {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [sortKey, setSortKey] = useState<SortKey>("recent");
  const [showSort, setShowSort] = useState(false);
  const stickyRef = useRef<HTMLDivElement>(null);

  const user = useVaultStore(s => s.user);
  const solutions = useVaultStore(s => s.solutions);
  const isFirebaseMode = useVaultStore(s => s.isFirebaseMode);
  const revisions = useVaultStore(s => s.revisions);

  const searchTerm = useVaultStore(s => s.searchTerm);
  const difficultyFilter = useVaultStore(s => s.difficultyFilter);
  const languageFilter = useVaultStore(s => s.languageFilter);
  const revisionFilter = useVaultStore(s => s.revisionFilter);
  const favoriteOnly = useVaultStore(s => s.favoriteOnly);
  const topicFilter = useVaultStore(s => s.topicFilter);
  const companyFilter = useVaultStore(s => s.companyFilter);
  const setFilters = useVaultStore(s => s.setFilters);
  const resetFilters = useVaultStore(s => s.resetFilters);
  const updateSolutionLocal = useVaultStore(s => s.updateSolution);
  const deleteSolutionLocal = useVaultStore(s => s.deleteSolution);
  const addSolutionLocal = useVaultStore(s => s.addSolution);

  const filters = useMemo(() => ({ searchTerm, difficultyFilter, languageFilter, revisionFilter, favoriteOnly, topicFilter, companyFilter }), [searchTerm, difficultyFilter, languageFilter, revisionFilter, favoriteOnly, topicFilter, companyFilter]);

  const allTopicTags = useMemo(() => { const s = new Set<string>(); solutions.forEach(sol => sol.topicTags.forEach(t => s.add(t))); return Array.from(s); }, [solutions]);
  const allLanguages = useMemo(() => { const s = new Set<string>(); solutions.forEach(sol => s.add(sol.programmingLanguage)); return Array.from(s); }, [solutions]);

  // Quick stats
  const stats = useMemo(() => ({
    total: solutions.filter(s => !s.archived).length,
    needRevision: solutions.filter(s => s.revisionStatus === "Need Revision" && !s.archived).length,
    mastered: solutions.filter(s => s.revisionStatus === "Mastered" && !s.archived).length,
    favorites: solutions.filter(s => s.favoriteStatus && !s.archived).length,
    learning: solutions.filter(s => s.revisionStatus === "Learning" && !s.archived).length,
  }), [solutions]);

  // AI Recommendations based on weak topic
  const aiRecs = useMemo(() => {
    const topicMap: Record<string, number> = {};
    solutions.forEach(s => s.topicTags.forEach(t => { topicMap[t] = (topicMap[t] || 0) + 1; }));
    const sorted = Object.entries(topicMap).sort((a, b) => a[1] - b[1]);
    const weakTopic = sorted[0]?.[0] || "Dynamic Programming";
    const recs = solutions.filter(s => s.topicTags.includes(weakTopic) && s.revisionStatus !== "Mastered").slice(0, 3);
    return { weakTopic, recs };
  }, [solutions]);

  // Today's focus
  const todayFocus = useMemo(() => {
    const overdue = solutions.find(s => s.revisionStatus === "Need Revision");
    const topicMap: Record<string, number> = {};
    solutions.forEach(s => s.topicTags.forEach(t => { topicMap[t] = (topicMap[t] || 0) + 1; }));
    const weak = Object.entries(topicMap).sort((a, b) => a[1] - b[1])[0]?.[0] || "Dynamic Programming";
    return { overdue, weakTopic: weak };
  }, [solutions]);

  // Filter + sort
  const filteredSolutions = useMemo(() => {
    let result = solutions.filter(sol => {
      const matchesSearch = sol.problemTitle.toLowerCase().includes(filters.searchTerm.toLowerCase()) || sol.problemNumber.toString().includes(filters.searchTerm) || sol.topicTags.some(t => t.toLowerCase().includes(filters.searchTerm.toLowerCase())) || sol.companyTags.some(t => t.toLowerCase().includes(filters.searchTerm.toLowerCase()));
      const matchesDiff = filters.difficultyFilter === "All" || sol.difficulty === filters.difficultyFilter;
      const matchesLang = filters.languageFilter === "All" || sol.programmingLanguage === filters.languageFilter;
      const matchesRev = filters.revisionFilter === "All" || sol.revisionStatus === filters.revisionFilter;
      const matchesFav = !filters.favoriteOnly || sol.favoriteStatus;
      const matchesTopic = filters.topicFilter === "All" || sol.topicTags.includes(filters.topicFilter);
      const matchesCompany = filters.companyFilter === "All" || sol.companyTags.includes(filters.companyFilter);
      return matchesSearch && matchesDiff && matchesLang && matchesRev && matchesFav && matchesTopic && matchesCompany && !sol.archived;
    });

    switch (sortKey) {
      case "recent": result = [...result].sort((a, b) => b.createdAt - a.createdAt); break;
      case "title": result = [...result].sort((a, b) => a.problemTitle.localeCompare(b.problemTitle)); break;
      case "difficulty_asc": {
        const o = { Easy: 0, Medium: 1, Hard: 2 };
        result = [...result].sort((a, b) => (o[a.difficulty as keyof typeof o] || 0) - (o[b.difficulty as keyof typeof o] || 0));
        break;
      }
      case "difficulty_desc": {
        const o = { Easy: 0, Medium: 1, Hard: 2 };
        result = [...result].sort((a, b) => (o[b.difficulty as keyof typeof o] || 0) - (o[a.difficulty as keyof typeof o] || 0));
        break;
      }
      case "revised": result = [...result].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)); break;
    }
    return result;
  }, [solutions, filters, sortKey]);

  const hasActiveFilters = filters.searchTerm || filters.difficultyFilter !== "All" || filters.languageFilter !== "All" || filters.favoriteOnly || filters.topicFilter !== "All" || filters.companyFilter !== "All";

  const handleToggleFavorite = async (solId: string, currentFav: boolean) => {
    updateSolutionLocal(solId, { favoriteStatus: !currentFav });
    toast.success(!currentFav ? "Added to favorites!" : "Removed from favorites.");
    if (isFirebaseMode && user) await updateSolutionAction(user.id, solId, { favoriteStatus: !currentFav });
  };

  const handleDelete = async (solId: string) => {
    deleteSolutionLocal(solId);
    toast.success("Solution deleted.");
    if (isFirebaseMode && user) await deleteSolutionAction(user.id, solId);
  };

  const handleDuplicate = async (sol: any) => {
    const newId = "sol-" + Math.random().toString(36).substring(2, 9) + "-" + Date.now();
    const dup = { ...sol, id: newId, problemTitle: sol.problemTitle + " (Copy)", createdAt: Date.now(), updatedAt: Date.now(), favoriteStatus: false };
    addSolutionLocal(dup, { versionTitle: "Cloned Draft", code: sol.solutionCode, timeComplexity: sol.timeComplexity, spaceComplexity: sol.spaceComplexity, explanation: sol.explanation || "Cloned." });
    toast.success("Solution duplicated!");
    if (isFirebaseMode && user) await addSolutionAction(user.id, dup, "Cloned Draft");
  };

  const SORT_OPTS: { key: SortKey; label: string }[] = [
    { key: "recent", label: "Most Recent" },
    { key: "revised", label: "Most Revised" },
    { key: "title", label: "Alphabetical" },
    { key: "difficulty_asc", label: "Easy → Hard" },
    { key: "difficulty_desc", label: "Hard → Easy" },
  ];

  return (
    <div className="space-y-5 pb-20 md:pb-0">

      {/* ═══ PAGE HEADER ═════════════════════════════════════════════════════ */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-400" />
            Solutions Catalog
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {stats.total} solutions · {stats.needRevision} need revision · {stats.mastered} mastered
          </p>
        </div>
        <Link href="/problems/new">
          <button className="flex items-center gap-2 px-4 py-2.5 bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-sm font-bold text-white rounded-xl shadow-md shadow-indigo-600/20 cursor-pointer active:scale-95 transition-all">
            <Plus className="w-4 h-4" /> New Solution
          </button>
        </Link>
      </div>

      {/* ═══ QUICK STATS STRIP ═══════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total", value: stats.total, color: "text-white", bg: "border-white/5", icon: LayoutGrid, action: () => resetFilters() },
          { label: "Need Revision", value: stats.needRevision, color: "text-rose-400", bg: "border-rose-500/15", icon: AlertCircle, action: () => setFilters({ revisionFilter: "Need Revision" as any }) },
          { label: "Mastered", value: stats.mastered, color: "text-emerald-400", bg: "border-emerald-500/15", icon: CheckCircle2, action: () => setFilters({ revisionFilter: "Mastered" as any }) },
          { label: "Favorites", value: stats.favorites, color: "text-amber-400", bg: "border-amber-500/15", icon: Star, action: () => setFilters({ favoriteOnly: true }) },
        ].map(s => {
          const Icon = s.icon;
          return (
            <button
              key={s.label}
              onClick={s.action}
              className={`glass-premium rounded-xl p-3 border ${s.bg} text-left hover:border-white/10 transition-all cursor-pointer active:scale-98 group`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
                  <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide mt-0.5">{s.label}</p>
                </div>
                <Icon className={`w-5 h-5 ${s.color} opacity-50 group-hover:opacity-80 transition-opacity`} />
              </div>
            </button>
          );
        })}
      </div>

      {/* ═══ TODAY'S FOCUS BANNER ════════════════════════════════════════════ */}
      {(todayFocus.overdue || true) && (
        <div className="glass-premium rounded-xl p-4 border border-white/5 flex flex-col sm:flex-row sm:items-center gap-4 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-px bg-linear-to-r from-transparent via-violet-500/20 to-transparent" />
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 bg-violet-500/10 border border-violet-500/20 rounded-xl shrink-0">
              <Target className="w-4 h-4 text-violet-400" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-violet-400 uppercase tracking-widest">Today&apos;s Focus</p>
              <div className="flex items-center gap-3 flex-wrap mt-0.5">
                {todayFocus.overdue && (
                  <span className="text-xs text-slate-300 font-semibold">
                    🔴 Revise: <span className="text-rose-300">{todayFocus.overdue.problemTitle}</span>
                  </span>
                )}
                <span className="text-xs text-slate-400 font-semibold">
                  ⚠️ Weak: <span className="text-amber-300">{todayFocus.weakTopic}</span>
                </span>
              </div>
            </div>
          </div>
          <div className="flex gap-2 shrink-0 sm:ml-auto">
            <Link href="/revision">
              <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-bold hover:bg-rose-500/15 transition-all cursor-pointer">
                <Zap className="w-3.5 h-3.5" />Start Revision
              </button>
            </Link>
            <Link href="/analytics">
              <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/4 border border-white/8 text-slate-300 text-xs font-bold hover:bg-white/6 transition-all cursor-pointer">
                <TrendingUp className="w-3.5 h-3.5" />Analytics
              </button>
            </Link>
          </div>
        </div>
      )}

      {/* ═══ AI RECOMMENDATION STRIP ═════════════════════════════════════════ */}
      {aiRecs.recs.length > 0 && (
        <div className="glass-premium rounded-xl p-4 border border-indigo-500/10">
          <div className="flex items-center gap-2 mb-3">
            <Brain className="w-4 h-4 text-violet-400" />
            <p className="text-xs font-bold text-slate-200">AI Recommendations</p>
            <span className="text-[10px] text-slate-500 font-medium">
              — improve your <span className="text-amber-400 font-semibold">{aiRecs.weakTopic}</span> score
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {aiRecs.recs.map(rec => (
              <Link key={rec.id} href={`/problems/${rec.id}`}>
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/3 border border-white/5 hover:border-indigo-500/25 hover:bg-indigo-500/5 transition-all cursor-pointer group">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${diffStyle(rec.difficulty).dot}`} />
                  <span className="text-xs font-semibold text-slate-300 group-hover:text-white transition-colors">{rec.problemTitle}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-indigo-400 transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ═══ STICKY FILTER BAR ════════════════════════════════════════════════ */}
      <div ref={stickyRef} className="sticky top-0 z-30 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-[rgba(8,6,18,0.92)] backdrop-blur-xl border-b border-white/5">
        <div className="space-y-3">
          {/* Row 1: Search + View + Sort */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Search */}
            <div className="flex-1 min-w-[200px] relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="text"
                value={filters.searchTerm}
                onChange={e => setFilters({ searchTerm: e.target.value })}
                placeholder="Search title, tag, company..."
                className="w-full pl-9 pr-4 py-2 rounded-xl text-sm text-white glass-input outline-none placeholder-slate-600"
              />
              {filters.searchTerm && (
                <button onClick={() => setFilters({ searchTerm: "" })} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* View mode toggle */}
            <div className="flex border border-white/8 bg-white/3 rounded-xl p-0.5 gap-0.5">
              {([["grid", Grid], ["list", List], ["kanban", Columns]] as const).map(([mode, Icon]) => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className={`p-2 rounded-lg cursor-pointer transition-all ${viewMode === mode ? "bg-indigo-600 text-white shadow-sm" : "text-slate-500 hover:text-slate-300"}`}
                  title={`${mode} view`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              ))}
            </div>

            {/* Sort dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowSort(v => !v)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/8 bg-white/3 text-xs font-semibold text-slate-300 hover:border-white/15 transition-all cursor-pointer"
              >
                <SortAsc className="w-3.5 h-3.5" />
                {SORT_OPTS.find(o => o.key === sortKey)?.label}
              </button>
              <AnimatePresence>
                {showSort && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    className="absolute right-0 top-full mt-1.5 w-44 rounded-xl border border-white/10 shadow-xl overflow-hidden z-50"
                    style={{ background: "rgba(12,10,24,0.98)", backdropFilter: "blur(12px)" }}
                  >
                    {SORT_OPTS.map(o => (
                      <button
                        key={o.key}
                        onClick={() => { setSortKey(o.key); setShowSort(false); }}
                        className={`w-full text-left px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${sortKey === o.key ? "text-indigo-400 bg-indigo-500/10" : "text-slate-400 hover:text-white hover:bg-white/4"}`}
                      >
                        {sortKey === o.key && "✓ "}{o.label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Row 2: Secondary filters */}
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-600 shrink-0" />

            {/* Difficulty chips */}
            {(["All", "Easy", "Medium", "Hard"] as const).map(d => (
              <button
                key={d}
                onClick={() => setFilters({ difficultyFilter: d })}
                className={`text-xs font-bold px-3 py-1.5 rounded-full border transition-all cursor-pointer ${
                  filters.difficultyFilter === d
                    ? d === "Easy" ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400" : d === "Medium" ? "border-amber-500/40 bg-amber-500/15 text-amber-400" : d === "Hard" ? "border-rose-500/40 bg-rose-500/15 text-rose-400" : "border-indigo-500/40 bg-indigo-500/15 text-indigo-400"
                    : "border-white/8 text-slate-500 hover:border-white/15 hover:text-slate-300"
                }`}
              >
                {d}
              </button>
            ))}

            <div className="w-px h-4 bg-white/10 mx-0.5" />

            {/* Revision status chips */}
            {(["All", "Need Revision", "Learning", "Revised", "Mastered"] as const).map(r => (
              <button
                key={r}
                onClick={() => setFilters({ revisionFilter: r })}
                className={`text-xs font-bold px-3 py-1.5 rounded-full border transition-all cursor-pointer ${filters.revisionFilter === r ? "border-violet-500/40 bg-violet-500/15 text-violet-300" : "border-white/8 text-slate-500 hover:border-white/15 hover:text-slate-300"}`}
              >
                {r === "All" ? "All Status" : r}
              </button>
            ))}

            <div className="w-px h-4 bg-white/10 mx-0.5" />

            {/* Favorite toggle */}
            <button
              onClick={() => setFilters({ favoriteOnly: !filters.favoriteOnly })}
              className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border transition-all cursor-pointer ${filters.favoriteOnly ? "border-amber-500/40 bg-amber-500/15 text-amber-400" : "border-white/8 text-slate-500 hover:border-white/15 hover:text-slate-300"}`}
            >
              <Star className={`w-3 h-3 ${filters.favoriteOnly ? "fill-amber-400" : ""}`} />
              Favorites
            </button>

            {/* Topic select */}
            {allTopicTags.length > 0 && (
              <select value={filters.topicFilter} onChange={e => setFilters({ topicFilter: e.target.value })} className="text-xs font-semibold px-3 py-1.5 rounded-full border border-white/8 bg-transparent text-slate-400 outline-none cursor-pointer hover:border-white/15">
                <option value="All">Topic: All</option>
                {allTopicTags.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            )}

            {/* Company select */}
            <select value={filters.companyFilter} onChange={e => setFilters({ companyFilter: e.target.value })} className="text-xs font-semibold px-3 py-1.5 rounded-full border border-white/8 bg-transparent text-slate-400 outline-none cursor-pointer hover:border-white/15">
              <option value="All">Company: All</option>
              {["Google", "Amazon", "Microsoft", "Meta", "Netflix", "Apple"].map(c => <option key={c} value={c}>{c}</option>)}
            </select>

            {hasActiveFilters && (
              <button onClick={resetFilters} className="text-xs font-bold text-rose-400 hover:text-rose-300 flex items-center gap-1 transition-colors cursor-pointer ml-auto">
                <X className="w-3.5 h-3.5" />Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results count */}
      <div className="flex items-center justify-between -mt-1">
        <p className="text-xs text-slate-500 font-semibold">
          {filteredSolutions.length} result{filteredSolutions.length !== 1 ? "s" : ""}
          {hasActiveFilters && " (filtered)"}
        </p>
        {hasActiveFilters && (
          <button onClick={resetFilters} className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer transition-colors">
            Clear filters
          </button>
        )}
      </div>

      {/* ═══ CATALOG BODY ════════════════════════════════════════════════════ */}
      {filteredSolutions.length > 0 ? (
        <>
          {/* GRID VIEW */}
          {viewMode === "grid" && (
            <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              <AnimatePresence mode="popLayout">
                {filteredSolutions.map(sol => (
                  <ProblemCard
                    key={sol.id}
                    sol={sol}
                    onFav={() => handleToggleFavorite(sol.id, sol.favoriteStatus)}
                    onDelete={() => handleDelete(sol.id)}
                    onDuplicate={() => handleDuplicate(sol)}
                  />
                ))}
              </AnimatePresence>
            </motion.div>
          )}

          {/* LIST VIEW */}
          {viewMode === "list" && (
            <div className="glass-premium rounded-xl overflow-hidden border border-white/5">
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full border-collapse text-left min-w-[700px]">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Diff</th>
                      <th className="py-3 px-4">Problem</th>
                      <th className="py-3 px-4">Language</th>
                      <th className="py-3 px-4">Complexity</th>
                      <th className="py-3 px-4">Tags</th>
                      <th className="py-3 px-4">Companies</th>
                      <th className="py-3 px-4">Added</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-xs">
                    {filteredSolutions.map(sol => {
                      const ds = diffStyle(sol.difficulty);
                      return (
                        <tr key={sol.id} className="hover:bg-white/2 transition-colors group">
                          <td className="py-3 px-4">
                            <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${revStyle(sol.revisionStatus)}`}>
                              {revEmoji(sol.revisionStatus)} {sol.revisionStatus}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${ds.badge}`}>{sol.difficulty}</span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-200 group-hover:text-indigo-400 transition-colors">
                              #{sol.problemNumber} {sol.problemTitle}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-400 font-semibold">{sol.programmingLanguage}</td>
                          <td className="py-3 px-4 font-mono text-[10px] text-indigo-300">{sol.timeComplexity} / {sol.spaceComplexity}</td>
                          <td className="py-3 px-4">
                            <div className="flex gap-1 flex-wrap">
                              {sol.topicTags.slice(0, 2).map((t: string) => (
                                <span key={t} className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/4 text-slate-400">{t}</span>
                              ))}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex gap-1 flex-wrap">
                              {sol.companyTags.slice(0, 2).map((c: string) => (
                                <span key={c} className="text-[9px] px-1.5 py-0.5 rounded-full border border-indigo-500/20 bg-indigo-500/5 text-indigo-400 font-bold">{c}</span>
                              ))}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-600 font-medium">{timeAgo(sol.createdAt)}</td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1 opacity-50 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => handleToggleFavorite(sol.id, sol.favoriteStatus)} className={`p-1.5 rounded-lg hover:bg-white/5 cursor-pointer ${sol.favoriteStatus ? "text-amber-400" : "text-slate-500"}`}>
                                <Star className={`w-3.5 h-3.5 ${sol.favoriteStatus ? "fill-amber-400" : ""}`} />
                              </button>
                              <button onClick={() => handleDuplicate(sol)} className="p-1.5 rounded-lg hover:bg-white/5 text-slate-500 hover:text-slate-300 cursor-pointer"><Copy className="w-3.5 h-3.5" /></button>
                              <button onClick={() => handleDelete(sol.id)} className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-500 hover:text-rose-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                              <Link href={`/problems/${sol.id}`}>
                                <button className="p-1.5 rounded-lg hover:bg-indigo-500/10 text-indigo-400 cursor-pointer"><ExternalLink className="w-3.5 h-3.5" /></button>
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* KANBAN VIEW */}
          {viewMode === "kanban" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
              {KANBAN_COLS.map(col => {
                const colSols = filteredSolutions.filter(s => s.revisionStatus === col.id);
                const Icon = col.icon;
                return (
                  <div key={col.id} className={`rounded-2xl border p-3 ${col.color}`}>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                        <span className={`text-xs font-bold ${col.text}`}>{col.label}</span>
                      </div>
                      <span className="text-xs font-black text-slate-400 bg-white/5 rounded-full px-2 py-0.5">
                        {colSols.length}
                      </span>
                    </div>
                    <div className="space-y-2 max-h-[480px] overflow-y-auto custom-scrollbar pr-0.5">
                      {colSols.length > 0 ? colSols.map(sol => (
                        <Link key={sol.id} href={`/problems/${sol.id}`}>
                          <div className="glass-premium rounded-xl p-3 border border-white/5 hover:border-white/10 transition-all cursor-pointer group">
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <span className={`text-[9px] font-bold px-1.5 py-0.5 border rounded-full ${diffStyle(sol.difficulty).badge}`}>{sol.difficulty}</span>
                              {sol.favoriteStatus && <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />}
                            </div>
                            <p className="text-xs font-bold text-slate-200 group-hover:text-indigo-400 transition-colors line-clamp-2 leading-snug">{sol.problemTitle}</p>
                            {sol.companyTags.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {sol.companyTags.slice(0, 2).map((c: string) => (
                                  <span key={c} className="text-[8px] font-bold px-1.5 py-0.5 rounded-full border border-indigo-500/20 text-indigo-400 bg-indigo-500/5">{c}</span>
                                ))}
                              </div>
                            )}
                            <p className="text-[10px] text-slate-600 mt-2">{timeAgo(sol.createdAt)}</p>
                          </div>
                        </Link>
                      )) : (
                        <div className="text-center py-8 border border-dashed border-white/8 rounded-xl">
                          <p className="text-xs text-slate-600 font-semibold">No problems</p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Empty State */
        <div className="text-center py-20 border border-dashed border-white/8 rounded-2xl glass-premium">
          <BookOpen className="w-12 h-12 text-slate-700 mx-auto mb-4" />
          <h3 className="text-base font-bold text-white">
            {hasActiveFilters ? "No matching solutions" : "No solutions yet"}
          </h3>
          <p className="text-sm text-slate-500 mt-1.5 max-w-xs mx-auto">
            {hasActiveFilters ? "Try adjusting your filters." : "Add your first solved problem to get started."}
          </p>
          <div className="flex items-center justify-center gap-3 mt-5">
            {hasActiveFilters && (
              <button onClick={resetFilters} className="px-4 py-2 rounded-xl border border-white/8 text-sm text-slate-300 hover:text-white hover:border-white/15 transition-all cursor-pointer">Reset Filters</button>
            )}
            <Link href="/problems/new">
              <button className="flex items-center gap-2 px-4 py-2 bg-linear-to-r from-violet-600 to-indigo-600 text-sm font-bold text-white rounded-xl cursor-pointer transition-all">
                <Plus className="w-4 h-4" />Add Solution
              </button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
