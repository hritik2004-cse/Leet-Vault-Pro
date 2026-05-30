"use client";
import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useVaultStore } from "@/store/useVaultStore";
import { 
  Network, 
  ChevronRight, 
  Lock, 
  Unlock, 
  CheckCircle2, 
  HelpCircle,
  Brain,
  Layers,
  ArrowRight,
  TrendingUp
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface SubTopic {
  id: string;
  name: string;
  prereqId?: string;
  description: string;
  problems: Array<{ id: string; title: string; difficulty: "Easy" | "Medium" | "Hard" }>;
}

interface TopicNode {
  category: string;
  description: string;
  subtopics: SubTopic[];
}

export default function LearningMapPage() {
  const solutions = useVaultStore((state) => state.solutions);
  const [selectedSubtopic, setSelectedSubtopic] = useState<SubTopic | null>(null);

  // DLOS Structured Syllabus Graph
  const learningMap: TopicNode[] = useMemo(() => [
    {
      category: "Arrays & Strings",
      description: "Foundational data structures and linear search optimizations.",
      subtopics: [
        {
          id: "two-pointers",
          name: "Two Pointers",
          description: "Scan elements from outer boundaries moving inward or at dual rates.",
          problems: [
            { id: "two-sum", title: "Two Sum", difficulty: "Easy" }
          ]
        },
        {
          id: "sliding-window",
          name: "Sliding Window",
          prereqId: "two-pointers",
          description: "Analyze continuous contiguous sub-segments dynamically.",
          problems: [
            { id: "two-sum", title: "Two Sum", difficulty: "Easy" }
          ]
        }
      ]
    },
    {
      category: "Advanced Structures",
      description: "Non-linear node relationships, trees, and doubly linked caching structures.",
      subtopics: [
        {
          id: "linked-lists",
          name: "Doubly Linked List",
          description: "Bidirectional pointers supporting constant time O(1) removals.",
          problems: [
            { id: "add-two-numbers", title: "Add Two Numbers", difficulty: "Medium" },
            { id: "lru-cache", title: "LRU Cache", difficulty: "Hard" }
          ]
        },
        {
          id: "trees-graphs",
          name: "Graph Traversals",
          prereqId: "linked-lists",
          description: "Explore cyclic grids or networks using BFS queue cycles and recursive DFS.",
          problems: [
            { id: "lru-cache", title: "LRU Cache", difficulty: "Hard" }
          ]
        }
      ]
    },
    {
      category: "Web & Concurrency",
      description: "Event loops, custom hooks state tracking, and promise concurrency limiters.",
      subtopics: [
        {
          id: "event-loop",
          name: "Event Loop & Timers",
          description: "Throttling event handlers dynamically using closures and setTimeout schedules.",
          problems: [
            { id: "debounce", title: "Debounce Function", difficulty: "Easy" }
          ]
        },
        {
          id: "concurrency",
          name: "Promise Concurrency",
          prereqId: "event-loop",
          description: "Manage multiple async promise workers in parallel under a strict pool capacity limit.",
          problems: [
            { id: "promise-pool", title: "Promise Pool Concurrency Limiter", difficulty: "Hard" }
          ]
        }
      ]
    },
    {
      category: "AI & Data Science",
      description: "Mathematical embedding projections, NLP tokenizer structures, and text segmentations.",
      subtopics: [
        {
          id: "vectors-math",
          name: "Vectors & Projections",
          description: "Evaluate spatial dot product cosine similarity between floating point embedding vectors.",
          problems: [
            { id: "cosine-similarity", title: "Cosine Similarity", difficulty: "Easy" }
          ]
        },
        {
          id: "nlp-data",
          name: "NLP Tokenizers",
          prereqId: "vectors-math",
          description: "Parse sentences and map alphabetic strings into transformer vocab index bounds.",
          problems: [
            { id: "simple-tokenizer", title: "Simple Text Tokenizer", difficulty: "Medium" }
          ]
        }
      ]
    }
  ], []);

  // Compute completed subtopic IDs dynamically from solutions database
  const solvedSet = useMemo(() => {
    return new Set(solutions.map(s => s.id));
  }, [solutions]);

  const isSubtopicUnlocked = (sub: SubTopic): boolean => {
    if (!sub.prereqId) return true;
    
    // Find the prerequisite subtopic
    let prereqSub: SubTopic | null = null;
    for (const node of learningMap) {
      const found = node.subtopics.find(s => s.id === sub.prereqId);
      if (found) {
        prereqSub = found;
        break;
      }
    }
    
    if (!prereqSub) return true;
    
    // Unlocked if all problems in prerequisite subtopic are solved
    return prereqSub.problems.every(p => solvedSet.has(p.id));
  };

  const getSubtopicStatus = (sub: SubTopic): "completed" | "active" | "locked" => {
    const allSolved = sub.problems.every(p => solvedSet.has(p.id));
    if (allSolved) return "completed";
    
    const unlocked = isSubtopicUnlocked(sub);
    return unlocked ? "active" : "locked";
  };

  return (
    <div className="h-full flex flex-col gap-6 relative select-none">
      
      {/* Dynamic Detail Side Panel */}
      <AnimatePresence>
        {selectedSubtopic && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-30 flex justify-end"
            onClick={() => setSelectedSubtopic(null)}
          >
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              className="w-full max-w-md h-full bg-[#07070d] border-l border-white/8 p-6 flex flex-col z-40 justify-between"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-6 overflow-y-auto custom-scrollbar pr-2">
                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                  <div className="flex items-center gap-2">
                    <Brain className="w-5 h-5 text-indigo-400" />
                    <span className="font-bold text-white tracking-wider text-xs uppercase">Syllabus Node Inspector</span>
                  </div>
                  <button 
                    onClick={() => setSelectedSubtopic(null)}
                    className="text-slate-500 hover:text-slate-300 text-xs font-semibold px-2 py-1 rounded bg-white/2 hover:bg-white/5 transition-colors"
                  >
                    Close
                  </button>
                </div>

                <div className="space-y-2">
                  <h2 className="text-lg font-bold text-white">{selectedSubtopic.name}</h2>
                  <span className={`inline-block text-[9px] uppercase tracking-widest font-bold px-2 py-0.5 rounded-full ${
                    getSubtopicStatus(selectedSubtopic) === "completed" 
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                      : getSubtopicStatus(selectedSubtopic) === "active"
                        ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                        : "bg-slate-500/10 text-slate-400 border border-slate-500/20"
                  }`}>
                    {getSubtopicStatus(selectedSubtopic).toUpperCase()}
                  </span>
                  <p className="text-xs text-slate-400 leading-relaxed pt-2">
                    {selectedSubtopic.description}
                  </p>
                </div>

                {/* Prerequisite Indicator */}
                {selectedSubtopic.prereqId && (
                  <div className="p-3.5 bg-white/1 rounded-xl border border-white/5 flex items-center justify-between">
                    <div className="space-y-0.5">
                      <span className="block text-[8px] uppercase tracking-widest font-bold text-slate-500">Prerequisite Node</span>
                      <span className="text-xs font-semibold text-slate-300">Requires completion of previous subtopic tasks.</span>
                    </div>
                    {isSubtopicUnlocked(selectedSubtopic) ? (
                      <Unlock className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Lock className="w-4 h-4 text-rose-400 shrink-0" />
                    )}
                  </div>
                )}

                {/* Problems checklist */}
                <div className="space-y-3">
                  <span className="text-[9px] uppercase tracking-widest font-bold text-slate-500">Required Target Problems</span>
                  <div className="space-y-2.5">
                    {selectedSubtopic.problems.map((prob) => {
                      const isSolved = solvedSet.has(prob.id);
                      return (
                        <div key={prob.id} className="p-3 bg-[#0e0e18] border border-white/5 rounded-xl flex items-center justify-between">
                          <div>
                            <span className="text-xs font-bold text-white block">{prob.title}</span>
                            <span className="text-[9px] text-slate-500 font-semibold uppercase">{prob.difficulty}</span>
                          </div>
                          {isSolved ? (
                            <span className="text-[9px] font-bold text-emerald-400 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Mastered
                            </span>
                          ) : isSubtopicUnlocked(selectedSubtopic) ? (
                            <Link href={`/problems/${prob.id}`}>
                              <button className="text-[9px] font-bold uppercase tracking-wider text-indigo-400 hover:text-white px-2.5 py-1.5 rounded-lg border border-indigo-500/20 bg-indigo-500/5 hover:bg-indigo-600 transition-all flex items-center gap-1 cursor-pointer">
                                Solve
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </Link>
                          ) : (
                            <span className="text-[9px] font-bold text-slate-500 flex items-center gap-1 select-none">
                              <Lock className="w-3 h-3" />
                              Locked
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="border-t border-white/5 pt-4">
                <button
                  onClick={() => setSelectedSubtopic(null)}
                  className="w-full py-2 bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-xs font-bold uppercase tracking-wider text-white rounded-lg shadow-md cursor-pointer active:scale-95 transition-all"
                >
                  Confirm Inspection
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header section */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
          Interactive Learning Journey Map
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">Visualize your DSA syllabus progression, check prerequisites dependency chains, and master placement tracks.</p>
      </div>

      {/* SYLLABUS ROADMAP GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        {learningMap.map((topic, topicIdx) => (
          <div key={topicIdx} className="glass-premium rounded-xl p-5 border border-white/5 relative overflow-hidden space-y-4">
            <div className="absolute top-0 left-0 w-full h-[1.5px] bg-linear-to-r from-transparent via-indigo-500/20 to-transparent" />
            
            <div>
              <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest flex items-center gap-1.5 mb-1 select-none">
                <Layers className="w-3.5 h-3.5 text-indigo-400" />
                Track 0{topicIdx + 1}
              </span>
              <h2 className="text-sm font-bold text-white">{topic.category}</h2>
              <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5">{topic.description}</p>
            </div>

            {/* Subtopics Flow Road */}
            <div className="space-y-4 pt-2 relative">
              {topic.subtopics.map((sub, subIdx) => {
                const status = getSubtopicStatus(sub);
                
                // Styling per status
                let cardStyle = "border-white/5 bg-white/1 hover:border-white/10 hover:bg-white/2 cursor-pointer";
                let badgeStyle = "bg-slate-500/10 text-slate-400 border border-slate-500/15";
                let textStyle = "text-slate-300";
                
                if (status === "completed") {
                  cardStyle = "border-emerald-500/20 bg-emerald-500/3 hover:bg-emerald-500/5 cursor-pointer shadow-sm shadow-emerald-500/2";
                  badgeStyle = "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
                  textStyle = "text-slate-200";
                } else if (status === "active") {
                  cardStyle = "border-indigo-500/30 bg-indigo-500/5 hover:border-indigo-500/50 hover:bg-indigo-500/10 cursor-pointer shadow-sm shadow-indigo-500/5";
                  badgeStyle = "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 animate-pulse";
                  textStyle = "text-white";
                }

                return (
                  <div key={sub.id} className="relative">
                    {/* SVG Connector Line */}
                    {subIdx > 0 && (
                      <div className="absolute -top-4 left-5 w-0.5 h-4 bg-slate-800 flex items-center justify-center">
                        <div className={`w-1 h-3 rounded ${status === "locked" ? "bg-slate-800" : "bg-indigo-600 animate-pulse"}`} />
                      </div>
                    )}

                    <div 
                      onClick={() => setSelectedSubtopic(sub)}
                      className={`p-3.5 rounded-xl border flex items-start gap-3.5 transition-all ${cardStyle}`}
                    >
                      <div className="shrink-0 mt-0.5">
                        {status === "completed" ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                        ) : status === "active" ? (
                          <Unlock className="w-5 h-5 text-indigo-400" />
                        ) : (
                          <Lock className="w-5 h-5 text-slate-600" />
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className={`text-xs font-bold ${textStyle}`}>{sub.name}</h3>
                          <span className={`text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${badgeStyle}`}>
                            {status}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 leading-normal line-clamp-1">
                          {sub.description}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* FOOTER LEGEND */}
      <div className="glass-premium rounded-xl p-4 border border-white/5 text-[10px] text-slate-500 font-semibold flex flex-wrap items-center justify-between gap-3 select-none">
        <span>Prerequisite roadmaps: locked modules automatically unlock as soon as prerequisite target challenges are mastered!</span>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-slate-500"><Lock className="w-3 h-3" /> Locked</span>
          <span className="flex items-center gap-1 text-indigo-400"><Unlock className="w-3 h-3" /> Active</span>
          <span className="flex items-center gap-1 text-emerald-400"><CheckCircle2 className="w-3 h-3" /> Completed</span>
        </div>
      </div>

    </div>
  );
}
