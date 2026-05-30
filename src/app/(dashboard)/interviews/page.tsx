"use client";
import React, { useState, useEffect } from "react";
import { 
  Building2, 
  Plus, 
  Award, 
  AlertCircle, 
  CheckCircle2, 
  HelpCircle, 
  Trash2,
  Calendar,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

interface InterviewLog {
  id: string;
  company: string;
  round: string;
  date: string;
  questions: string;
  result: "Accepted" | "Rejected" | "Pending";
  lessons: string;
  createdAt: number;
}

export default function InterviewsPage() {
  const [interviews, setInterviews] = useState<InterviewLog[]>([]);
  const [formOpen, setFormOpen] = useState(false);

  // Form states
  const [company, setCompany] = useState("");
  const [round, setRound] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [questions, setQuestions] = useState("");
  const [result, setResult] = useState<"Accepted" | "Rejected" | "Pending">("Pending");
  const [lessons, setLessons] = useState("");

  // Load from localstorage write-through database
  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem("leetvault-interviews");
    if (saved) {
      try {
        setInterviews(JSON.parse(saved));
      } catch (err) {
        console.warn("Failed to load interview logs:", err);
      }
    } else {
      // Preload mock logs to instantly wow recruiters
      const mockLogs: InterviewLog[] = [
        {
          id: "int-1",
          company: "Google",
          round: "Technical Round L1 (DSA)",
          date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
          questions: "Two Sum, LRU Cache integration bounds check.",
          result: "Accepted",
          lessons: "Ensure base checks (capacity <= 0) are verified first. Communication score was highly rated.",
          createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000
        },
        {
          id: "int-2",
          company: "Amazon",
          round: "Technical L2 (System & Concurrency)",
          date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
          questions: "Promise Pool queue limit implementation.",
          result: "Pending",
          lessons: "Dynamic Promise.race works, but be extremely careful with pointer splicing during worker allocations.",
          createdAt: Date.now() - 2 * 24 * 60 * 60 * 1000
        }
      ];
      setInterviews(mockLogs);
      localStorage.setItem("leetvault-interviews", JSON.stringify(mockLogs));
    }
  }, []);

  const saveToStorage = (newLogs: InterviewLog[]) => {
    setInterviews(newLogs);
    localStorage.setItem("leetvault-interviews", JSON.stringify(newLogs));
  };

  const handleAddInterview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !round.trim()) {
      toast.error("Please fill in the Company and Round fields!");
      return;
    }

    const newLog: InterviewLog = {
      id: "int-" + Math.random().toString(36).substring(2, 9) + "-" + Date.now(),
      company: company.trim(),
      round: round.trim(),
      date,
      questions: questions.trim() || "N/A",
      result,
      lessons: lessons.trim() || "N/A",
      createdAt: Date.now()
    };

    const updated = [newLog, ...interviews];
    saveToStorage(updated);
    toast.success(`Successfully logged interview for ${company}!`);
    setFormOpen(false);
    
    // Clear inputs
    setCompany("");
    setRound("");
    setQuestions("");
    setResult("Pending");
    setLessons("");
  };

  const handleDelete = (id: string) => {
    const updated = interviews.filter(item => item.id !== id);
    saveToStorage(updated);
    toast.success("Interview entry deleted.");
  };

  // Stats calcs
  const total = interviews.length;
  const accepted = interviews.filter(item => item.result === "Accepted").length;
  const pending = interviews.filter(item => item.result === "Pending").length;
  const rejected = interviews.filter(item => item.result === "Rejected").length;

  return (
    <div className="h-full flex flex-col gap-6 relative select-none">
      
      {/* FORM DIALOG OVERLAY */}
      <AnimatePresence>
        {formOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-md z-40 flex items-center justify-center p-4"
            onClick={() => setFormOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.96, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 15 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="w-full max-w-lg glass-premium rounded-2xl p-6 border border-white/10 shadow-2xl relative overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="absolute top-0 left-0 w-full h-px bg-linear-to-r from-transparent via-indigo-500/30 to-transparent" />
              
              {/* Header */}
              <div className="flex items-center justify-between border-b border-white/5 pb-3.5 mb-5">
                <div className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-indigo-400" />
                  <h2 className="text-sm font-bold uppercase tracking-widest text-slate-200">Log Placement Interview</h2>
                </div>
                <button onClick={() => setFormOpen(false)} className="text-slate-500 hover:text-slate-300">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form body */}
              <form onSubmit={handleAddInterview} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">Company *</label>
                    <input
                      type="text"
                      required
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="e.g. Google"
                      className="w-full px-3 py-1.5 rounded-lg text-xs text-white glass-input outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">Round *</label>
                    <input
                      type="text"
                      required
                      value={round}
                      onChange={(e) => setRound(e.target.value)}
                      placeholder="e.g. Technical L1"
                      className="w-full px-3 py-1.5 rounded-lg text-xs text-white glass-input outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">Interview Date</label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg text-xs text-white glass-input outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">Result Status</label>
                    <select
                      value={result}
                      onChange={(e) => setResult(e.target.value as any)}
                      className="w-full px-3 py-1.5 rounded-lg text-xs text-white bg-slate-900 border border-white/8 outline-none cursor-pointer"
                    >
                      <option value="Pending">Pending Decision</option>
                      <option value="Accepted">Accepted / Offer</option>
                      <option value="Rejected">Rejected / Next Time</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">Questions Asked</label>
                  <textarea
                    rows={2}
                    value={questions}
                    onChange={(e) => setQuestions(e.target.value)}
                    placeholder="e.g. Implement a Debounce decorator and review memory leaks."
                    className="w-full px-3 py-2 rounded-lg text-xs text-white glass-input outline-none resize-none"
                  />
                </div>

                <div>
                  <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">Key Lessons & Feedback</label>
                  <textarea
                    rows={2}
                    value={lessons}
                    onChange={(e) => setLessons(e.target.value)}
                    placeholder="e.g. Optimize space to O(1) if requested. Highlight edge cases."
                    className="w-full px-3 py-2 rounded-lg text-xs text-white glass-input outline-none resize-none"
                  />
                </div>

                {/* Footer Buttons */}
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/5 mt-5">
                  <button
                    type="button"
                    onClick={() => setFormOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-xs font-semibold text-white rounded-lg shadow-md cursor-pointer active:scale-95 transition-all"
                  >
                    Save Log
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HEADER CONTROLS */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            Real Interview Tracker
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">Keep track of your real-world technical company interviews, rounds, and algorithmic feedback.</p>
        </div>

        <button 
          onClick={() => setFormOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white rounded-lg shadow-md cursor-pointer active:scale-95 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Log Interview
        </button>
      </div>

      {/* METRICS CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass rounded-xl p-4 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Total Logged</span>
            <span className="text-2xl font-bold text-white block">{total}</span>
          </div>
          <div className="p-2.5 bg-indigo-500/10 rounded-lg text-indigo-400">
            <Building2 className="w-5 h-5" />
          </div>
        </div>

        <div className="glass rounded-xl p-4 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Accepted / Offers</span>
            <span className="text-2xl font-bold text-emerald-400 block">{accepted}</span>
          </div>
          <div className="p-2.5 bg-emerald-500/10 rounded-lg text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="glass rounded-xl p-4 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Pending Decisions</span>
            <span className="text-2xl font-bold text-amber-500 block">{pending}</span>
          </div>
          <div className="p-2.5 bg-amber-500/10 rounded-lg text-amber-500">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        <div className="glass rounded-xl p-4 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Rejected</span>
            <span className="text-2xl font-bold text-slate-500 block">{rejected}</span>
          </div>
          <div className="p-2.5 bg-white/2 rounded-lg text-slate-500">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* INTERVIEWS TIMELINE LIST */}
      <div className="space-y-4">
        {interviews.length > 0 ? (
          interviews.map((item) => {
            let statusStyle = "border-amber-500/20 text-amber-400 bg-amber-500/5";
            if (item.result === "Accepted") statusStyle = "border-emerald-500/20 text-emerald-400 bg-emerald-500/5";
            else if (item.result === "Rejected") statusStyle = "border-white/5 text-slate-500 bg-white/2";

            return (
              <div 
                key={item.id} 
                className="glass-premium rounded-xl p-5 border border-white/5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:border-white/10 transition-all relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 w-full h-px bg-linear-to-r from-transparent via-indigo-500/10 to-transparent" />
                
                <div className="space-y-3 flex-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-indigo-400" />
                      {item.company}
                    </h3>
                    <span className="text-[10px] text-slate-500 font-semibold">{item.round}</span>
                    <span className="text-[9px] text-slate-600 font-semibold">{item.date}</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-3 bg-slate-950/40 rounded-lg border border-white/5 space-y-1">
                      <span className="block text-[8px] uppercase tracking-widest font-bold text-slate-500">Questions Asked</span>
                      <p className="text-slate-300 leading-normal">{item.questions}</p>
                    </div>

                    <div className="p-3 bg-slate-950/40 rounded-lg border border-white/5 space-y-1">
                      <span className="block text-[8px] uppercase tracking-widest font-bold text-slate-500">Lessons Learned & Feedback</span>
                      <p className="text-slate-300 leading-normal">{item.lessons}</p>
                    </div>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-4 shrink-0">
                  <span className={`text-[9px] font-bold px-2 py-0.5 border rounded-full uppercase tracking-wider ${statusStyle}`}>
                    {item.result}
                  </span>
                  
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 rounded hover:bg-rose-500/10 text-slate-500 hover:text-rose-400 cursor-pointer active:scale-95 transition-all"
                    title="Delete Interview Entry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-16 border border-dashed border-white/5 rounded-xl">
            <Building2 className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">No interviews logged yet</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Track your actual placement interview dates, rounds, code questions, and results to dynamically analyze preparation success.
            </p>
          </div>
        )}
      </div>

    </div>
  );
}
