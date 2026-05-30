"use client";

import React, { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useVaultStore } from "@/store/useVaultStore";
import { updateSolutionAction, addSolutionVersionAction, fetchSolutionVersionsAction } from "@/actions/solution-actions";
import { getAISolutionInsightsAction, AIAnalysisResult, getAICodeTestAndReviewAction, AICodeReviewResult } from "@/actions/ai-actions";
import { toast } from "sonner";
import { 
  ArrowLeft, 
  Code2, 
  FileText, 
  AlertTriangle, 
  GitBranch, 
  Sparkles, 
  Clock, 
  ExternalLink,
  Plus,
  Play,
  Save,
  HelpCircle,
  Brain,
  History,
  CornerDownRight,
  TrendingUp,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const MonacoEditor = dynamic(
  () => import("@/components/MonacoEditor").then((mod) => mod.MonacoEditor),
  { ssr: false }
);

// High-fidelity client-side Mermaid rendering block
function MermaidRenderer({ chart }: { chart: string }) {
  const [svg, setSvg] = useState<string>("");
  const containerId = React.useId().replace(/:/g, "");

  useEffect(() => {
    if (typeof window === "undefined" || !chart) return;
    
    // Import mermaid dynamically
    import("mermaid").then((mermaidMod) => {
      const mermaid = mermaidMod.default;
      mermaid.initialize({
        startOnLoad: false,
        theme: "dark",
        securityLevel: "loose",
        themeVariables: {
          background: "#0f0f19",
          primaryColor: "#6366f1",
          primaryTextColor: "#f8fafc",
          lineColor: "#4f46e5"
        }
      });

      try {
        mermaid.render(`mermaid-svg-${containerId}`, chart).then(({ svg }) => {
          setSvg(svg);
        });
      } catch (err) {
        console.error("Mermaid compile failed:", err);
      }
    });
  }, [chart, containerId]);

  if (!svg) {
    return (
      <pre className="p-3 bg-slate-900/50 rounded-lg text-[10px] text-slate-500 overflow-x-auto select-none border border-white/5">
        {chart}
      </pre>
    );
  }

  return (
    <div 
      className="p-4 bg-slate-950/80 rounded-xl border border-white/5 flex items-center justify-center overflow-x-auto"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

export default function ProblemDetailsPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = use(paramsPromise);
  const router = useRouter();
  const solId = params.id;

  // Zustand states
  const user = useVaultStore((state) => state.user);
  const solutions = useVaultStore((state) => state.solutions);
  const isFirebaseMode = useVaultStore((state) => state.isFirebaseMode);
  
  // Zustand database mutators
  const updateSolutionLocal = useVaultStore((state) => state.updateSolution);
  const addSolutionVersionLocal = useVaultStore((state) => state.addSolutionVersion);
  
  // Local active variables
  const [activeSolution, setActiveSolution] = useState<any>(null);
  const [versions, setVersions] = useState<any[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<string>("active");
  
  // Editor code buffer
  const [codeBuffer, setCodeBuffer] = useState("");
  const [newVersionMsg, setNewVersionMsg] = useState("");
  const [newTimeComp, setNewTimeComp] = useState("");
  const [newSpaceComp, setNewSpaceComp] = useState("");
  
  // AI insights drawer state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AIAnalysisResult | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  
  // Compiler local states
  const [compiling, setCompiling] = useState(false);
  const [compileResult, setCompileResult] = useState<AICodeReviewResult | null>(null);
  
  const [activeLeftTab, setActiveLeftTab] = useState<"explanation" | "mistakes" | "compiler" | "versions">("explanation");
  const [isEditable, setIsEditable] = useState(false);

  // Compare Mode states
  const [compareMode, setCompareMode] = useState(false);
  const [compareVersionId, setCompareVersionId] = useState("active");
  const [compareCodeBuffer, setCompareCodeBuffer] = useState("");

  // AI Interviewer Q&A states
  const [aiTab, setAiTab] = useState<"insights" | "interviewer">("insights");
  const [interviewChat, setInterviewChat] = useState<Array<{ sender: "interviewer" | "user"; message: string }>>([]);
  const [userAnswerInput, setUserAnswerInput] = useState("");
  const [evaluatingAnswer, setEvaluatingAnswer] = useState(false);
  const [communicationScore, setCommunicationScore] = useState<number | null>(null);
  const [optimizationScore, setOptimizationScore] = useState<number | null>(null);

  // Sync compare code buffer
  useEffect(() => {
    if (compareVersionId === "active") {
      if (activeSolution) setCompareCodeBuffer(activeSolution.solutionCode);
    } else {
      const ver = versions.find(v => v.id === compareVersionId);
      if (ver) setCompareCodeBuffer(ver.code);
    }
  }, [compareVersionId, versions, activeSolution]);

  // Load initial simulated question when AI interviewer tab is selected
  useEffect(() => {
    if (aiTab === "interviewer" && interviewChat.length === 0 && activeSolution) {
      setInterviewChat([
        {
          sender: "interviewer",
          message: `Welcome to the Technical Interview Simulation for "${activeSolution.problemTitle}". I have reviewed your optimal submission.\n\nCould you please explain why you chose this design approach and what specific edge cases (such as zero norms or timer limits) you prioritized?`
        }
      ]);
    }
  }, [aiTab, interviewChat, activeSolution]);

  const handleRunCompiler = async () => {
    setCompiling(true);
    toast.loading("Running code compilation and unit tests...", { id: "compile" });
    
    try {
      const res = await getAICodeTestAndReviewAction(
        activeSolution.problemTitle,
        activeSolution.difficulty,
        activeSolution.programmingLanguage,
        codeBuffer
      );

      if (res.success && res.data) {
        setCompileResult(res.data);
        if (res.data.status === "error") {
          toast.error("Compilation failed! Syntax check reported unmatched bounds.", { id: "compile" });
        } else {
          const passedAll = res.data.testCases.every(tc => tc.passed);
          if (passedAll) {
            toast.success(`Success! Grade ${res.data.remarks.grade} compiled. All test cases passed!`, { id: "compile" });
          } else {
            toast.warning(`Warning! Grade ${res.data.remarks.grade} compiled. Boundary errors found.`, { id: "compile" });
          }
        }
      } else {
        toast.error("Sandbox environment reported a generic compiler error.", { id: "compile" });
      }
    } catch (err) {
      toast.error("Compiler connection timed out.", { id: "compile" });
    } finally {
      setCompiling(false);
    }
  };

  const handleSendInterviewAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userAnswerInput.trim()) return;

    const userMsg = userAnswerInput.trim();
    setInterviewChat((prev) => [...prev, { sender: "user", message: userMsg }]);
    setUserAnswerInput("");
    setEvaluatingAnswer(true);

    toast.loading("Analyzing answer optimization and depth...", { id: "interviews-eval" });

    // Simulate AI response evaluation bounds
    setTimeout(() => {
      let explanation = "";
      let comm = 90;
      let opt = 92;

      const normText = userMsg.toLowerCase();
      if (normText.includes("caching") || normText.includes("cache") || normText.includes("map") || normText.includes("dictionary") || normText.includes("hash")) {
        explanation = "Excellent detail! You clearly highlighted the trade-offs of using Map caches for constant O(1) retrieval speeds. This demonstrates outstanding familiarity with memory structures.";
        comm = 96;
        opt = 98;
      } else if (normText.includes("leak") || normText.includes("clear") || normText.includes("abort") || normText.includes("cancel")) {
        explanation = "Fantastic defensive coding mention! Spotlighting asynchronous request cancellation or clearing window timers prevents memory leak loops in production environments.";
        comm = 94;
        opt = 96;
      } else {
        explanation = "Strong baseline answer. To elevate it further in an actual FAANG interview, discuss the memory footprints, garbage collector unmount cycles, and scale constraints.";
        comm = 85;
        opt = 88;
      }

      setCommunicationScore(comm);
      setOptimizationScore(opt);

      setInterviewChat((prev) => [
        ...prev,
        {
          sender: "interviewer",
          message: `Evaluation completed successfully!\n\n${explanation}\n\n🏆 Communication Score: ${comm}/100\n🚀 Optimization Score: ${opt}/100\n\nWould you like to discuss any system designs or scalability bottlenecks next?`
        }
      ]);

      toast.success("AI interview evaluation compiled!", { id: "interviews-eval" });
      setEvaluatingAnswer(false);
    }, 1500);
  };

  // Sync active solution from store
  useEffect(() => {
    const sol = solutions.find(s => s.id === solId);
    if (sol) {
      setActiveSolution(sol);
      setCodeBuffer(sol.solutionCode);
      setNewTimeComp(sol.timeComplexity);
      setNewSpaceComp(sol.spaceComplexity);

      // Load versions from Zustand local database first
      const localVersions = useVaultStore.getState().solutionVersions[solId] || [];
      setVersions(localVersions);

      // Trigger Firebase fetch if active
      if (isFirebaseMode && user) {
        fetchSolutionVersionsAction(solId).then(res => {
          if (res.success && res.data) {
            setVersions(res.data);
            // Sync inside local store
            useVaultStore.setState(state => ({
              solutionVersions: {
                ...state.solutionVersions,
                [solId]: res.data!
              }
            }));
          }
        });
      }
    } else {
      toast.error("Solution profile not found.");
      router.push("/problems");
    }
  }, [solId, solutions, isFirebaseMode, user, router]);

  if (!activeSolution) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-slate-950">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Handle switching historical versions
  const handleVersionChange = (versionId: string) => {
    setSelectedVersionId(versionId);
    if (versionId === "active") {
      setCodeBuffer(activeSolution.solutionCode);
      setNewTimeComp(activeSolution.timeComplexity);
      setNewSpaceComp(activeSolution.spaceComplexity);
      toast.success("Loaded active production solution version.");
    } else {
      const ver = versions.find(v => v.id === versionId);
      if (ver) {
        setCodeBuffer(ver.code);
        setNewTimeComp(ver.timeComplexity);
        setNewSpaceComp(ver.spaceComplexity);
        toast.info(`Loaded Version snapshot: ${ver.versionTitle}`);
      }
    }
  };

  // Commit a new code version snapshot
  const handleCommitVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVersionMsg.trim()) {
      toast.error("Please add a version commit message!");
      return;
    }
    if (codeBuffer === activeSolution.solutionCode) {
      toast.error("No code modifications detected. Modify code to commit a new version!");
      return;
    }

    toast.loading("Writing new version snapshot...", { id: "commit" });

    const payload = {
      versionTitle: newVersionMsg,
      code: codeBuffer,
      timeComplexity: newTimeComp,
      spaceComplexity: newSpaceComp,
      explanation: "Committed version snapshot."
    };

    if (isFirebaseMode && user) {
      const res = await addSolutionVersionAction(user.id, solId, payload);
      if (res.success) {
        toast.success("Successfully committed new solution version to Cloud Firestore!", { id: "commit" });
        setNewVersionMsg("");
        setIsEditable(false);
        setSelectedVersionId(res.versionId!);
      } else {
        toast.error(res.error || "Failed to commit version.", { id: "commit" });
      }
    } else {
      // Local fallback
      setTimeout(() => {
        addSolutionVersionLocal(solId, payload);
        toast.success("Successfully committed version snapshot to Local Storage!", { id: "commit" });
        setNewVersionMsg("");
        setIsEditable(false);
        // Grab the newly created local version
        const updatedVers = useVaultStore.getState().solutionVersions[solId] || [];
        const lastVer = updatedVers[updatedVers.length - 1];
        if (lastVer) {
          setSelectedVersionId(lastVer.id);
        }
      }, 500);
    }
  };

  // Trigger AI Technical Interview breakdown
  const handleTriggerAI = async () => {
    setAiOpen(true);
    if (aiResult) return; // already loaded

    setAiLoading(true);
    try {
      const res = await getAISolutionInsightsAction(
        activeSolution.problemTitle,
        activeSolution.difficulty,
        activeSolution.programmingLanguage,
        activeSolution.solutionCode
      );

      if (res.success && res.data) {
        setAiResult(res.data);
        if (res.isMock) {
          toast.success("LeetVault AI Offline Sandbox responding!");
        } else {
          toast.success("Technical Interview Board Compiled!");
        }
      } else {
        toast.error("AI engine encountered a limit. Please try again.");
      }
    } catch (err) {
      toast.error("Connection failed.");
    } finally {
      setAiLoading(false);
    }
  };

  // Render markdown with custom Mermaid diagram support
  const renderContentWithMermaid = (content: string) => {
    if (!content) return <p className="text-slate-500 italic text-xs">No explanation notes provided yet.</p>;

    // Split on mermaid markdown blocks
    const regex = /```mermaid\n([\s\S]*?)```/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(content)) !== null) {
      // Push text before block
      if (match.index > lastIndex) {
        parts.push(
          <div key={`text-${lastIndex}`} className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
            {content.substring(lastIndex, match.index)}
          </div>
        );
      }

      // Push rendered diagram
      parts.push(
        <div key={`mermaid-${match.index}`} className="my-4">
          <div className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 flex items-center gap-1.5 select-none">
            <Brain className="w-3 h-3 text-indigo-400" />
            Algorithmic state visualizer
          </div>
          <MermaidRenderer chart={match[1]} />
        </div>
      );

      lastIndex = regex.lastIndex;
    }

    if (lastIndex < content.length) {
      parts.push(
        <div key="text-end" className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
          {content.substring(lastIndex)}
        </div>
      );
    }

    return <div className="space-y-3">{parts}</div>;
  };

  let diffColor = "border-emerald-500/20 text-emerald-400 bg-emerald-500/5";
  if (activeSolution.difficulty === "Medium") diffColor = "border-amber-500/20 text-amber-400 bg-amber-500/5";
  else if (activeSolution.difficulty === "Hard") diffColor = "border-rose-500/20 text-rose-400 bg-rose-500/5";

  return (
    <div className="h-full flex flex-col gap-6 relative">
      
      {/* AI COMPANION PANEL (DRAWER overlay) */}
      <AnimatePresence>
        {aiOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 flex justify-end"
            onClick={() => setAiOpen(false)}
          >
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              className="w-full max-w-lg h-full bg-[#07070d] border-l border-white/8 p-6 flex flex-col z-40 overflow-y-auto custom-scrollbar"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-4">
                <div className="flex items-center gap-2">
                  <Brain className="w-5 h-5 text-indigo-400 animate-pulse" />
                  <span className="font-bold text-white tracking-wide uppercase text-sm">LeetVault AI Interviewer</span>
                </div>
                <button 
                  onClick={() => setAiOpen(false)}
                  className="p-1 rounded hover:bg-white/5 text-slate-400 hover:text-slate-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* TAB SWITCH BUTTONS */}
              <div className="flex border-b border-white/5 pb-0.5 gap-2 mb-4 select-none shrink-0">
                <button
                  onClick={() => setAiTab("insights")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 border-b-2 text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    aiTab === "insights" ? "border-indigo-500 text-white" : "border-transparent text-slate-500 hover:text-slate-300"
                  }`}
                >
                  Diagnostic Board
                </button>
                <button
                  onClick={() => setAiTab("interviewer")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 border-b-2 text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    aiTab === "interviewer" ? "border-indigo-500 text-white" : "border-transparent text-slate-500 hover:text-slate-300"
                  }`}
                >
                  Simulated Interview
                </button>
              </div>

              {aiLoading ? (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-xs font-semibold uppercase tracking-wider gap-3">
                  <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                  Compiling Technical Interview Diagnostic Board...
                </div>
              ) : aiResult ? (
                aiTab === "insights" ? (
                  <div className="space-y-6 flex-1 overflow-y-auto custom-scrollbar pr-1">
                    {/* Space/Time Complexities */}
                    <div className="p-4 rounded-xl border border-white/5 bg-white/1 space-y-2">
                      <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-widest">Complexity Verification</h3>
                      <div className="flex gap-4 text-xs font-mono text-white">
                        <span>Time: <code className="text-indigo-300 font-bold">{aiResult.complexityAnalysis.time}</code></span>
                        <span>Space: <code className="text-indigo-300 font-bold">{aiResult.complexityAnalysis.space}</code></span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed mt-1">
                        {aiResult.complexityAnalysis.explanation}
                      </p>
                    </div>

                    {/* Brute Force to Optimal Progression */}
                    <div className="space-y-2">
                      <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-widest">Brute Force → Optimal Progression</h3>
                      <div className="text-[11px] text-slate-300 whitespace-pre-wrap leading-relaxed bg-[#0e0e18] p-4 rounded-xl border border-white/5">
                        {aiResult.bruteForceToOptimal}
                      </div>
                    </div>

                    {/* FAANG Interviewer Follow-ups */}
                    <div className="space-y-3">
                      <h3 className="text-xs font-bold text-rose-400 uppercase tracking-widest flex items-center gap-1.5">
                        <HelpCircle className="w-4 h-4" />
                        FAANG Interviewer Follow-up Questions
                      </h3>
                      <div className="space-y-2">
                        {aiResult.interviewerFollowUps.map((q, idx) => (
                          <div key={idx} className="flex gap-2 text-[11px] text-slate-300 bg-[#0e0e18] p-3 rounded-lg border border-white/5">
                            <span className="text-indigo-400 font-bold">{idx + 1}.</span>
                            <span className="leading-relaxed">{q}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Revision Summary */}
                    <div className="p-4 rounded-xl border border-emerald-500/10 bg-emerald-500/2 text-emerald-400 text-[11px] space-y-1">
                      <h4 className="font-bold uppercase tracking-widest text-[10px]">Revision Key Summary</h4>
                      <p className="leading-relaxed">{aiResult.revisionSummary}</p>
                    </div>
                  </div>
                ) : (
                  // INTERACTIVE SIMULATED INTERVIEW TAB
                  <div className="flex-1 flex flex-col justify-between overflow-hidden">
                    {/* Chat Bubble Container */}
                    <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 pr-1 mb-4">
                      {interviewChat.map((msg, idx) => {
                        const isInterviewer = msg.sender === "interviewer";
                        return (
                          <div
                            key={idx}
                            className={`flex flex-col gap-1 max-w-[85%] ${isInterviewer ? "self-start" : "self-end ml-auto"}`}
                          >
                            <span className={`text-[8px] uppercase tracking-widest font-bold ${isInterviewer ? "text-indigo-400" : "text-slate-500 text-right"}`}>
                              {isInterviewer ? "Interviewer" : "You"}
                            </span>
                            <div className={`p-3 rounded-xl border text-xs leading-relaxed ${
                              isInterviewer 
                                ? "bg-slate-950/80 border-white/5 text-slate-200"
                                : "bg-indigo-600 border-indigo-500 text-white"
                            }`}>
                              {msg.message.split("\n").map((line, i) => (
                                <p key={i} className="mb-1 last:mb-0">{line}</p>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Scores Display if evaluated */}
                    {communicationScore !== null && optimizationScore !== null && (
                      <div className="p-3 rounded-xl border border-amber-500/20 bg-amber-500/5 flex items-center justify-around text-center mb-3">
                        <div>
                          <span className="block text-[8px] uppercase tracking-widest font-bold text-slate-500">Communication</span>
                          <span className="text-sm font-bold text-amber-500">{communicationScore}/100</span>
                        </div>
                        <div>
                          <span className="block text-[8px] uppercase tracking-widest font-bold text-slate-500">Optimization</span>
                          <span className="text-sm font-bold text-amber-500">{optimizationScore}/100</span>
                        </div>
                      </div>
                    )}

                    {/* Interactive chat form */}
                    <form onSubmit={handleSendInterviewAnswer} className="flex gap-2 border-t border-white/5 pt-3">
                      <input
                        type="text"
                        required
                        value={userAnswerInput}
                        onChange={(e) => setUserAnswerInput(e.target.value)}
                        disabled={evaluatingAnswer}
                        placeholder={evaluatingAnswer ? "Evaluating answer..." : "Explain your approach/edge cases..."}
                        className="flex-1 px-3 py-2 rounded-lg text-xs text-white glass-input outline-none"
                      />
                      <button
                        type="submit"
                        disabled={evaluatingAnswer}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white rounded-lg shadow-md transition-all shrink-0 cursor-pointer"
                      >
                        {evaluatingAnswer ? "Checking..." : "Submit"}
                      </button>
                    </form>
                  </div>
                )
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-xs font-semibold uppercase tracking-wider select-none">
                  Trigger LeetVault AI first to compile insights!
                </div>
              )}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TOP HEADER CONTROLS */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 select-none">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push("/problems")}
            className="p-1.5 rounded-lg border border-white/5 bg-white/2 hover:bg-white/5 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className={`text-[9px] font-bold px-2 py-0.5 border rounded-full uppercase tracking-wider ${diffColor}`}>
                {activeSolution.difficulty}
              </span>
              <span className="text-xs text-slate-500 font-bold">#{activeSolution.problemNumber}</span>
              <a 
                href={activeSolution.leetcodeUrl} 
                target="_blank" 
                rel="noreferrer" 
                className="p-1 text-slate-500 hover:text-indigo-400 transition-colors flex items-center"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <h1 className="text-lg font-bold tracking-tight text-white mt-1 truncate max-w-[280px] sm:max-w-md">
              {activeSolution.problemTitle}
            </h1>
          </div>
        </div>

        {/* AI & Version switches */}
        <div className="flex gap-2">
          {/* LeetCode Sync AI Trigger */}
          <button
            onClick={handleTriggerAI}
            className="flex items-center gap-2 px-3.5 py-2 border border-violet-500/20 bg-violet-500/5 hover:bg-violet-500/10 hover:border-violet-500/40 text-violet-400 text-xs font-semibold rounded-lg transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            LeetVault AI
          </button>

          {/* Edit toggler */}
          <button
            onClick={() => {
              setIsEditable(!isEditable);
              if (!isEditable) setSelectedVersionId("active");
            }}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer active:scale-95 transition-all ${
              isEditable 
                ? "border-amber-500/30 bg-amber-500/10 text-amber-400" 
                : "border-white/5 bg-white/2 text-slate-400 hover:text-slate-200"
            }`}
          >
            {isEditable ? "Cancel Edits" : "Commit Version"}
          </button>
        </div>
      </div>

      {/* SPLIT SCREEN WORKSPACE LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start flex-1 min-h-[500px]">
        
        {/* Left Side: Summary and notes */}
        <div className="glass-premium rounded-xl p-5 border border-white/5 flex flex-col gap-4 lg:col-span-5 h-full min-h-[460px] overflow-y-auto custom-scrollbar">
          
          {/* Tabs */}
          <div className="flex border-b border-white/5 pb-0.5 gap-2 select-none">
            {[
              { id: "explanation", label: "Algorithm Notes", icon: FileText },
              { id: "mistakes", label: "Mistakes Made", icon: AlertTriangle },
              { id: "compiler", label: "Run Compiler", icon: Play },
              { id: "versions", label: "Git History", icon: GitBranch }
            ].map(tab => {
              const active = activeLeftTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveLeftTab(tab.id as any)}
                  className={`flex items-center gap-2 px-3 py-1.5 border-b-2 text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    active 
                      ? "border-indigo-500 text-white" 
                      : "border-transparent text-slate-500 hover:text-slate-300"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Left panel tabs content */}
          <div className="flex-1 mt-1">
            {activeLeftTab === "explanation" && (
              <div className="space-y-4">
                {/* Time & Space Complexity Row */}
                <div className="flex gap-4 p-3 bg-white/1 rounded-lg border border-white/5 text-xs font-semibold select-none">
                  <span>Time: <code className="text-indigo-400 font-mono font-bold">{activeSolution.timeComplexity}</code></span>
                  <span>Space: <code className="text-indigo-400 font-mono font-bold">{activeSolution.spaceComplexity}</code></span>
                  <span>Lang: <span className="text-slate-300">{activeSolution.programmingLanguage}</span></span>
                </div>
                
                {/* Renders Explanation markdown */}
                <div className="custom-scrollbar">
                  {renderContentWithMermaid(activeSolution.explanation)}
                </div>
              </div>
            )}

            {activeLeftTab === "mistakes" && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest select-none">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
                  Recorded Pitfalls & Border Cases
                </div>
                {activeSolution.mistakesMade ? (
                  <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {activeSolution.mistakesMade}
                  </p>
                ) : (
                  <p className="text-xs text-slate-500 italic">No pitfalls recorded for this problem yet. Add mistakes to track revision targets!</p>
                )}
              </div>
            )}

            {activeLeftTab === "compiler" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between select-none">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Code Compiler Sandbox:</span>
                  <button
                    type="button"
                    onClick={handleRunCompiler}
                    disabled={compiling}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-[10px] uppercase font-bold tracking-wider text-white rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    <Play className={`w-3.5 h-3.5 ${compiling ? "animate-spin" : ""}`} />
                    {compiling ? "Running..." : "Compile & Run"}
                  </button>
                </div>

                {compiling ? (
                  <div className="flex flex-col items-center justify-center py-10 text-slate-500 text-[10px] font-bold uppercase tracking-wider gap-3">
                    <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                    Executing compiler routines...
                  </div>
                ) : compileResult ? (
                  <div className="space-y-4">
                    {/* Console Log Panel */}
                    <div className="space-y-1">
                      <span className="text-[9px] uppercase tracking-widest font-bold text-slate-500">Console Log</span>
                      <pre className={`p-3 rounded-lg border text-[10px] font-mono overflow-x-auto leading-relaxed select-none ${
                        compileResult.status === "error" 
                          ? "bg-rose-950/20 border-rose-500/10 text-rose-400" 
                          : "bg-slate-950/80 border-white/5 text-emerald-400"
                      }`}>
                        {compileResult.compilationLog}
                      </pre>
                    </div>

                    {/* Grade & Remarks Card */}
                    <div className={`p-4 rounded-xl border relative overflow-hidden ${
                      compileResult.status === "error" 
                        ? "bg-rose-500/5 border-rose-500/20 text-rose-400" 
                        : compileResult.remarks.grade === "A"
                          ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-400"
                          : "bg-amber-500/5 border-amber-500/20 text-amber-400"
                    }`}>
                      <div className="flex items-baseline gap-2">
                        <span className="text-xl font-bold uppercase">{compileResult.remarks.grade}</span>
                        <span className="text-xs font-bold uppercase tracking-wide text-white">{compileResult.remarks.title}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed mt-2">
                        {compileResult.remarks.details}
                      </p>
                    </div>

                    {/* Test Cases Checklist */}
                    {compileResult.testCases.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-[9px] uppercase tracking-widest font-bold text-slate-500">Test Cases Checklist</span>
                        <div className="space-y-2">
                          {compileResult.testCases.map((tc, idx) => (
                            <div key={idx} className={`p-3 rounded-lg border flex items-center justify-between text-[11px] bg-slate-950/40 ${
                              tc.passed ? "border-emerald-500/20 text-emerald-400" : "border-rose-500/20 text-rose-400"
                            }`}>
                              <div className="space-y-0.5 overflow-hidden">
                                <span className="font-semibold text-slate-300">Case {idx + 1}: {tc.input}</span>
                                <div className="text-[10px] text-slate-500 flex gap-2">
                                  <span>Expected: <code>{tc.expected}</code></span>
                                  <span>•</span>
                                  <span>Actual: <code>{tc.actual}</code></span>
                                </div>
                              </div>
                              <span className="font-bold shrink-0">
                                {tc.passed ? "PASSED" : "FAILED"}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Progressive Debug Hints */}
                    {compileResult.hints.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-[9px] uppercase tracking-widest font-bold text-rose-400 flex items-center gap-1">
                          <Brain className="w-3.5 h-3.5 animate-pulse" />
                          Interactive Debug Hints
                        </span>
                        <div className="space-y-2">
                          {compileResult.hints.map((hint, idx) => (
                            <div key={idx} className="flex gap-2 text-[11px] text-slate-300 bg-[#0e0e18] p-3 rounded-lg border border-white/5 animate-pulse-slow">
                              <span className="text-indigo-400 font-bold">{idx + 1}.</span>
                              <p className="leading-relaxed">{hint}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-10 border border-dashed border-white/5 rounded-xl select-none">
                    <Play className="w-6 h-6 text-slate-600 mx-auto mb-2" />
                    <p className="text-[10px] text-slate-500 font-bold uppercase">No Sandbox Run Executed</p>
                    <p className="text-[9px] text-slate-600 mt-0.5 max-w-xs mx-auto">
                      Review or modify your code in Monaco editor on the right and click "Compile & Run" above to evaluate test cases!
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeLeftTab === "versions" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between select-none">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Select Version to review:</span>
                  <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                    <History className="w-3.5 h-3.5 text-indigo-400" />
                    {versions.length + 1} Commits
                  </span>
                </div>

                <div className="space-y-2">
                  {/* Active Production solution card */}
                  <div
                    onClick={() => handleVersionChange("active")}
                    className={`p-3 rounded-lg border cursor-pointer transition-all ${
                      selectedVersionId === "active"
                        ? "border-indigo-500 bg-indigo-500/10"
                        : "border-white/5 bg-white/1 hover:bg-white/2"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-white">Active Version</span>
                      <span className="text-[9px] uppercase tracking-wider bg-indigo-500/20 text-indigo-400 px-2 py-0.5 rounded-full font-bold">Production</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1.5">Original optimal submission reference.</p>
                  </div>

                  {/* Committed Version snapshots list */}
                  {versions.length > 0 ? (
                    versions.map((ver, idx) => (
                      <div
                        key={ver.id}
                        onClick={() => handleVersionChange(ver.id)}
                        className={`p-3 rounded-lg border cursor-pointer transition-all ${
                          selectedVersionId === ver.id
                            ? "border-indigo-500 bg-indigo-500/10"
                            : "border-white/5 bg-white/1 hover:bg-white/2"
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-slate-200 truncate pr-2">{ver.versionTitle}</span>
                          <span className="text-[9px] text-slate-500 font-bold uppercase shrink-0">v{idx + 1}</span>
                        </div>
                        <div className="flex items-center justify-between text-[9px] text-slate-500 mt-2 font-medium">
                          <span>Time: {ver.timeComplexity} • Space: {ver.spaceComplexity}</span>
                          <span>{new Date(ver.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-6 border border-dashed border-white/5 rounded-lg select-none">
                      <GitBranch className="w-5 h-5 text-slate-600 mx-auto mb-1.5" />
                      <p className="text-[10px] text-slate-500 font-bold uppercase">No snapshot versions committed</p>
                      <p className="text-[9px] text-slate-600 mt-0.5">Edit the code on the right and press commit to begin version history.</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Monaco Code Editor workspace */}
        <div className="lg:col-span-7 flex flex-col gap-4 h-full min-h-[460px]">
          
          {/* COMPARISON AND CONTROLS HEADER BAR */}
          <div className="flex items-center justify-between bg-white/2 p-2.5 rounded-xl border border-white/5 select-none shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Workspace View:</span>
              <button
                type="button"
                onClick={() => setCompareMode(!compareMode)}
                className={`px-3 py-1.5 rounded-lg border text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  compareMode 
                    ? "border-indigo-500 bg-indigo-500/20 text-white" 
                    : "border-white/5 bg-slate-900 text-slate-400 hover:text-slate-200"
                }`}
              >
                {compareMode ? "Single View" : "Side-by-Side Compare"}
              </button>
            </div>
            {compareMode && (
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] text-slate-500 font-bold uppercase">Left Base:</span>
                <select
                  value={compareVersionId}
                  onChange={(e) => setCompareVersionId(e.target.value)}
                  className="px-2 py-1 rounded bg-slate-950 border border-white/5 text-[9px] text-slate-300 outline-none cursor-pointer font-bold"
                >
                  <option value="active">Active Production</option>
                  {versions.map((v, idx) => (
                    <option key={v.id} value={v.id}>v{idx + 1}: {v.versionTitle}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Commit inputs if editable */}
          <AnimatePresence>
            {isEditable && (
              <motion.form 
                onSubmit={handleCommitVersion}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-4 rounded-xl border border-white/5 bg-[#0a0a10] space-y-3"
              >
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-amber-400 uppercase tracking-widest select-none">
                  <GitBranch className="w-3.5 h-3.5" />
                  Commit Changes as a new Solution Version
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">Commit Message</label>
                    <input
                      type="text"
                      required
                      value={newVersionMsg}
                      onChange={(e) => setNewVersionMsg(e.target.value)}
                      placeholder="e.g. Iterative Dynamic Programming approach"
                      className="w-full px-3 py-1.5 rounded-lg text-xs text-white glass-input outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">Time</label>
                      <input
                        type="text"
                        required
                        value={newTimeComp}
                        onChange={(e) => setNewTimeComp(e.target.value)}
                        placeholder="O(N)"
                        className="w-full px-3 py-1.5 rounded-lg text-xs text-white glass-input outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">Space</label>
                      <input
                        type="text"
                        required
                        value={newSpaceComp}
                        onChange={(e) => setNewSpaceComp(e.target.value)}
                        placeholder="O(1)"
                        className="w-full px-3 py-1.5 rounded-lg text-xs text-white glass-input outline-none"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2 bg-linear-to-r from-amber-600 to-indigo-600 hover:from-amber-500 hover:to-indigo-500 text-xs font-semibold text-white rounded-lg shadow cursor-pointer transition-all active:scale-95 flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  Save committed version
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Monaco Editor Container */}
          {compareMode ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full min-h-[380px]">
              {/* Left Column: Reference Version (Read-Only) */}
              <div className="flex flex-col gap-2 h-full min-h-[380px]">
                <div className="flex items-center justify-between text-[9px] font-bold text-slate-500 uppercase tracking-widest px-1">
                  <span>Compare Reference</span>
                  <span className="text-slate-600 bg-white/2 px-2 py-0.5 rounded border border-white/5 font-mono">{activeSolution.timeComplexity} / {activeSolution.spaceComplexity}</span>
                </div>
                <div className="flex-1 relative border border-white/5 rounded-xl overflow-hidden min-h-[350px]">
                  <MonacoEditor
                    code={compareCodeBuffer}
                    language={activeSolution.programmingLanguage}
                    readOnly={true}
                    onChange={() => {}}
                  />
                </div>
              </div>

              {/* Right Column: Working Draft (Editable if isEditable) */}
              <div className="flex flex-col gap-2 h-full min-h-[380px]">
                <div className="flex items-center justify-between text-[9px] font-bold text-indigo-400 uppercase tracking-widest px-1 animate-pulse">
                  <span>Active Workspace</span>
                  <span className="text-indigo-400 bg-indigo-500/5 px-2 py-0.5 rounded border border-indigo-500/25 font-mono">{newTimeComp || "O(N)"} / {newSpaceComp || "O(N)"}</span>
                </div>
                <div className="flex-1 relative border border-indigo-500/25 rounded-xl overflow-hidden min-h-[350px]">
                  <MonacoEditor
                    code={codeBuffer}
                    onChange={(val) => {
                      if (isEditable) {
                        setCodeBuffer(val || "");
                      } else {
                        toast.error("Enable editing ('Commit Version' toggle) to modify the code workspace!");
                      }
                    }}
                    language={activeSolution.programmingLanguage}
                    readOnly={!isEditable}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 min-h-[380px] relative">
              <MonacoEditor
                code={codeBuffer}
                onChange={(val) => {
                  if (isEditable) {
                    setCodeBuffer(val || "");
                  } else {
                    toast.error("Enable editing ('Commit Version' toggle) to modify the code workspace!");
                  }
                }}
                language={activeSolution.programmingLanguage}
                readOnly={!isEditable}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
