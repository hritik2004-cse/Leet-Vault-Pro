"use client";

import React, { useState, useMemo } from "react";
import { useVaultStore } from "@/store/useVaultStore";
import { updateRevisionStatusAction } from "@/actions/revision-actions";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { 
  CalendarRange, 
  HelpCircle, 
  CheckCircle2, 
  AlertCircle, 
  BookOpen, 
  RefreshCw, 
  Sparkles,
  ArrowRight,
  TrendingUp,
  BrainCircuit,
  CornerDownRight,
  BookmarkCheck
} from "lucide-react";

export default function RevisionSystemPage() {
  const user = useVaultStore((state) => state.user);
  const solutions = useVaultStore((state) => state.solutions);
  const revisions = useVaultStore((state) => state.revisions);
  const isFirebaseMode = useVaultStore((state) => state.isFirebaseMode);
  
  // Zustand mutators
  const updateRevisionStatusLocal = useVaultStore((state) => state.updateRevisionStatus);

  // States
  const [flipped, setFlipped] = useState(false);
  const [activeCardIdx, setActiveCardIdx] = useState(0);

  // Filter due cards
  const dueCards = useMemo(() => {
    const now = Date.now();
    return revisions
      .filter((rev) => rev.dueDate <= now && rev.status !== "Mastered")
      .map((rev) => {
        const sol = solutions.find((s) => s.id === rev.solutionId);
        return {
          ...rev,
          solution: sol
        };
      })
      .filter(card => card.solution !== undefined); // purge broken refs
  }, [revisions, solutions]);

  const activeCard = dueCards[activeCardIdx];

  // Stats summaries
  const totalRevisions = revisions.length;
  const overdueCount = dueCards.length;
  const masteredCount = revisions.filter(r => r.status === "Mastered").length;
  const learningCount = revisions.filter(r => r.status === "Learning").length;
  const needRevisionCount = revisions.filter(r => r.status === "Need Revision").length;

  const handleGrade = async (rating: "again" | "hard" | "good" | "easy") => {
    if (!activeCard) return;

    const solId = activeCard.solutionId;
    toast.loading("Recording review grade...", { id: "grade" });

    // Update local Zustand store immediately for snappy feedback
    updateRevisionStatusLocal(solId, rating);
    
    // Sync to cloud if configured
    if (isFirebaseMode && user) {
      try {
        const res = await updateRevisionStatusAction(user.id, solId, rating);
        if (res.success) {
          toast.success(`Review logged! Next due in ${res.intervalDays} days.`, { id: "grade" });
        } else {
          toast.error(res.error || "Failed to log review to Cloud.", { id: "grade" });
        }
      } catch (err) {
        toast.error("Network sync error.", { id: "grade" });
      }
    } else {
      toast.success(`Simulated SRS update logged locally!`, { id: "grade" });
    }

    // Reset card flip and advance idx
    setFlipped(false);
    if (activeCardIdx >= dueCards.length - 1) {
      setActiveCardIdx(0); // wrap around if completed
    }
  };

  return (
    <div className="space-y-6">
      {/* Dynamic Header */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
          Spaced Repetition Revision
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">Retain algorithmic patterns indefinitely using structured SuperMemo spaced repetitions.</p>
      </div>

      {/* STATS OVERVIEW DECK */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 select-none">
        {/* Overdue */}
        <div className="glass-premium rounded-xl p-4 flex items-center justify-between border border-white/5">
          <div className="space-y-1">
            <span className="text-[9px] font-bold uppercase tracking-widest text-slate-500">Overdue Review</span>
            <p className="text-2xl font-bold text-rose-400">{overdueCount}</p>
            <p className="text-[9px] text-slate-500 font-medium">SRS queue pending</p>
          </div>
          <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-lg">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        {/* Mastered */}
        <div className="glass-premium rounded-xl p-4 flex items-center justify-between border border-white/5">
          <div className="space-y-1">
            <span className="text-[9px] font-bold uppercase tracking-widest text-slate-500">Mastered Patterns</span>
            <p className="text-2xl font-bold text-emerald-400">{masteredCount}</p>
            <p className="text-[9px] text-slate-500 font-medium">SRS Interval &ge; 30d</p>
          </div>
          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg">
            <BookmarkCheck className="w-5 h-5" />
          </div>
        </div>

        {/* Learning */}
        <div className="glass-premium rounded-xl p-4 flex items-center justify-between border border-white/5">
          <div className="space-y-1">
            <span className="text-[9px] font-bold uppercase tracking-widest text-slate-500">Learning State</span>
            <p className="text-2xl font-bold text-amber-500">{learningCount}</p>
            <p className="text-[9px] text-slate-500 font-medium">Active practice sets</p>
          </div>
          <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-lg">
            <RefreshCw className="w-5 h-5" />
          </div>
        </div>

        {/* Total Records */}
        <div className="glass-premium rounded-xl p-4 flex items-center justify-between border border-white/5">
          <div className="space-y-1">
            <span className="text-[9px] font-bold uppercase tracking-widest text-slate-500">Revision Coverage</span>
            <p className="text-2xl font-bold text-indigo-400">{totalRevisions}</p>
            <p className="text-[9px] text-slate-500 font-medium">Tracked solution entries</p>
          </div>
          <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-lg">
            <CalendarRange className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* FLASHCARD INTERACTIVE WORKSPACE */}
      <div className="max-w-2xl mx-auto py-4">
        {activeCard ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400 px-1 select-none">
              <span>Reviewing Due Solution <span className="text-white font-bold">{activeCardIdx + 1}</span> of <span className="text-white font-bold">{overdueCount}</span></span>
              <span>Next interval: {activeCard.intervalDays}d</span>
            </div>

            {/* Flashcard Animation Wrapper */}
            <motion.div 
              layout
              className="w-full min-h-[360px] rounded-2xl p-6 border border-white/8 bg-[#0a0a10] shadow-xl relative overflow-hidden flex flex-col justify-between"
            >
              <div className="absolute top-0 left-0 w-full h-[3px] bg-linear-to-r from-violet-600 via-indigo-600 to-indigo-500" />
              
              {/* CARD FRONT STATE */}
              {!flipped ? (
                <div className="space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 select-none">
                      <span className="text-[10px] font-bold px-2.5 py-0.5 border border-amber-500/20 text-amber-400 bg-amber-500/5 rounded-full uppercase tracking-wider">
                        {activeCard.solution!.difficulty}
                      </span>
                      <span className="text-xs font-bold text-slate-500">#{activeCard.solution!.problemNumber}</span>
                    </div>

                    <h2 className="text-xl font-extrabold tracking-tight text-white mt-2">
                      {activeCard.solution!.problemTitle}
                    </h2>

                    <div className="flex items-center gap-2 text-xs text-slate-400 select-none">
                      <span>Programming Language: <strong className="text-slate-200">{activeCard.solution!.programmingLanguage}</strong></span>
                      <span>•</span>
                      <span>Active Complexity: <strong className="text-indigo-400 font-mono">{activeCard.solution!.timeComplexity}</strong></span>
                    </div>

                    {/* Topic Tags */}
                    <div className="flex flex-wrap gap-1.5 pt-3 select-none">
                      {activeCard.solution!.topicTags.map((tag) => (
                        <span key={tag} className="text-[10px] font-semibold px-2.5 py-1 rounded-md bg-white/2 text-slate-400">
                          {tag}
                        </span>
                      ))}
                    </div>

                    {/* Company tags */}
                    {activeCard.solution!.companyTags.length > 0 && (
                      <div className="pt-2 select-none">
                        <p className="text-[9px] font-bold uppercase tracking-widest text-slate-500 mb-1">Company targets</p>
                        <div className="flex flex-wrap gap-1">
                          {activeCard.solution!.companyTags.map((comp) => (
                            <span key={comp} className="text-[9px] uppercase tracking-wider font-bold px-2 py-0.5 rounded border border-indigo-500/10 text-indigo-400/80 bg-indigo-500/2">
                              {comp}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => setFlipped(true)}
                    className="w-full py-2.5 rounded-xl border border-indigo-500/20 bg-indigo-500/5 text-indigo-400 font-bold hover:bg-indigo-500/10 transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-[0.98] select-none"
                  >
                    <BrainCircuit className="w-4 h-4 animate-pulse" />
                    Reveal Solution Code & Notes
                  </button>
                </div>
              ) : (
                /* CARD BACK STATE (FLIPPED) */
                <div className="space-y-4 flex-1 flex flex-col justify-between overflow-hidden">
                  <div className="space-y-4 overflow-y-auto custom-scrollbar flex-1 pr-1">
                    <div>
                      <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-widest border-b border-white/5 pb-1">Code Solution Snippet</h3>
                      <pre className="mt-2 p-3 bg-slate-950/80 rounded-lg text-slate-300 font-mono text-[10px] overflow-x-auto leading-relaxed border border-white/5 max-h-[160px] custom-scrollbar">
                        {activeCard.solution!.solutionCode}
                      </pre>
                    </div>

                    <div>
                      <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-widest border-b border-white/5 pb-1">Concept Summary & Explanation</h3>
                      <p className="mt-2 text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                        {activeCard.solution!.explanation || "No explanation notes registered."}
                      </p>
                    </div>

                    {activeCard.solution!.mistakesMade && (
                      <div className="p-3 bg-rose-500/5 border border-rose-500/10 rounded-lg text-[11px] text-rose-400/90 leading-relaxed">
                        <strong className="block text-[10px] font-bold uppercase tracking-wider mb-0.5">Critical mistakes noted:</strong>
                        {activeCard.solution!.mistakesMade}
                      </div>
                    )}
                  </div>

                  {/* SRS recall grading triggers */}
                  <div className="space-y-3 pt-3 border-t border-white/5">
                    <p className="text-center text-[10px] font-bold text-slate-500 uppercase tracking-widest select-none">Rate your recall level to schedule next review:</p>
                    <div className="grid grid-cols-4 gap-2">
                      <button
                        onClick={() => handleGrade("again")}
                        className="py-2.5 rounded-lg border border-rose-500/20 text-rose-400 bg-rose-500/5 hover:bg-rose-500/10 text-xs font-bold transition-all cursor-pointer text-center"
                      >
                        Again
                        <span className="block text-[8px] font-medium text-rose-600 mt-0.5">Reset (1d)</span>
                      </button>
                      <button
                        onClick={() => handleGrade("hard")}
                        className="py-2.5 rounded-lg border border-amber-500/20 text-amber-400 bg-amber-500/5 hover:bg-amber-500/10 text-xs font-bold transition-all cursor-pointer text-center"
                      >
                        Hard
                        <span className="block text-[8px] font-medium text-amber-600 mt-0.5">Slow (1.2x)</span>
                      </button>
                      <button
                        onClick={() => handleGrade("good")}
                        className="py-2.5 rounded-lg border border-indigo-500/20 text-indigo-400 bg-indigo-500/5 hover:bg-indigo-500/10 text-xs font-bold transition-all cursor-pointer text-center"
                      >
                        Good
                        <span className="block text-[8px] font-medium text-indigo-600 mt-0.5">Standard</span>
                      </button>
                      <button
                        onClick={() => handleGrade("easy")}
                        className="py-2.5 rounded-lg border border-emerald-500/20 text-emerald-400 bg-emerald-500/5 hover:bg-emerald-500/10 text-xs font-bold transition-all cursor-pointer text-center"
                      >
                        Easy
                        <span className="block text-[8px] font-medium text-emerald-600 mt-0.5">Boost (30d)</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>

            {/* Skip Card */}
            <div className="flex justify-end pr-1 select-none">
              <button
                onClick={() => {
                  setFlipped(false);
                  setActiveCardIdx((prev) => (prev + 1) % dueCards.length);
                  toast.info("Skipped active card.");
                }}
                className="flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-slate-300 uppercase tracking-widest cursor-pointer"
              >
                Skip problem
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          /* Empty Due Deck State */
          <div className="text-center py-16 border border-dashed border-white/5 rounded-xl glass-premium select-none">
            <BookOpen className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <h3 className="text-sm font-bold text-white uppercase tracking-widest">SRS Revision Queue Clear!</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
              Fantastic consistency. All your saved coding challenge revision targets are currently up to date!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
