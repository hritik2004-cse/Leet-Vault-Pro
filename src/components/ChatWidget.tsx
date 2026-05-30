"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  MessageCircle, X, Send, Bot, User, Sparkles, 
  Loader2, Trash2, ChevronDown 
} from "lucide-react";
import { useVaultStore } from "@/store/useVaultStore";
import { getChatbotResponseAction } from "@/actions/chat-actions";

interface Message {
  id: string;
  role: "user" | "bot";
  content: string;
  ts: number;
}

const QUICK_PROMPTS = [
  "What should I revise today?",
  "Suggest problems for my weak topics",
  "Explain sliding window technique",
  "How do I prepare for Google?"
];

const STORAGE_KEY = "leetvault_chat_history";

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [unread, setUnread] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Read user context from Zustand
  const solutions = useVaultStore(s => s.solutions);
  const revisions = useVaultStore(s => s.revisions);
  const user = useVaultStore(s => s.user);

  // Compute context for chatbot
  const chatContext = useMemo(() => {
    const now = Date.now();
    const overdueRevisions = revisions.filter(r => r.dueDate <= now && r.status !== "Mastered").length;
    const masteredCount = revisions.filter(r => r.status === "Mastered").length;

    // Topic strength calculation
    const topicCounts: Record<string, number> = {};
    solutions.forEach(s => s.topicTags.forEach(t => { topicCounts[t] = (topicCounts[t] || 0) + 1; }));
    const sorted = Object.entries(topicCounts).sort((a, b) => b[1] - a[1]);
    const strongestTopic = sorted[0]?.[0] || "Arrays";
    const weakestTopic = sorted[sorted.length - 1]?.[0] || "Dynamic Programming";

    return {
      totalSolved: solutions.length,
      weakestTopic,
      strongestTopic,
      overdueRevisions,
      masteredCount,
      companyGoal: user?.companyGoals?.[0] || "All",
      currentStreak: user?.streak?.current || 0,
      recentProblems: solutions.slice(-5).map(s => s.problemTitle)
    };
  }, [solutions, revisions, user]);

  // Load history from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Message[];
        setMessages(parsed.slice(-50)); // Keep last 50 messages
      } else {
        // Welcome message on first open
        const welcome: Message = {
          id: "welcome",
          role: "bot",
          content: `Hi! I'm **LeetBot** 🤖 — your personal AI learning assistant.\n\nI know your profile: **${chatContext.totalSolved} problems solved**, **${chatContext.currentStreak}-day streak**, weakest in **${chatContext.weakestTopic}**.\n\nAsk me anything about DSA, interview prep, or your study plan!`,
          ts: Date.now()
        };
        setMessages([welcome]);
      }
    } catch {}
  }, []);

  // Persist to localStorage
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    }
  }, [messages]);

  // Scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Focus input when opened
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100);
      setUnread(0);
    }
  }, [open]);

  const sendMessage = async (text?: string) => {
    const msgText = (text || input).trim();
    if (!msgText || loading) return;

    setInput("");

    const userMsg: Message = { id: Date.now().toString(), role: "user", content: msgText, ts: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const { reply } = await getChatbotResponseAction(msgText, chatContext);
      const botMsg: Message = { id: (Date.now() + 1).toString(), role: "bot", content: reply, ts: Date.now() };
      setMessages(prev => [...prev, botMsg]);
      if (!open) setUnread(n => n + 1);
    } catch {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(), role: "bot",
        content: "Sorry, I ran into an issue. Please try again!", ts: Date.now()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = () => {
    localStorage.removeItem(STORAGE_KEY);
    setMessages([{
      id: "reset",
      role: "bot",
      content: "Chat history cleared. How can I help you?",
      ts: Date.now()
    }]);
  };

  // Render markdown-style bold/bullet text
  const renderContent = (content: string) => {
    return content.split("\n").map((line, i) => {
      const formatted = line
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
        .replace(/`(.*?)`/g, "<code class=\"bg-white/10 px-1.5 py-0.5 rounded text-xs font-mono\">$1</code>");
      const isBullet = line.startsWith("•") || line.startsWith("-");
      return (
        <span key={i} className={`block ${isBullet ? "pl-2" : ""} ${i > 0 && line === "" ? "mt-1.5" : ""}`}
          dangerouslySetInnerHTML={{ __html: formatted }} />
      );
    });
  };

  return (
    <>
      {/* FLOATING CHAT BUBBLE — bottom-right corner */}
      <motion.button
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen(true)}
        className={`fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-linear-to-tr from-violet-600 to-indigo-600 shadow-xl shadow-indigo-600/30 flex items-center justify-center border border-white/10 cursor-pointer transition-all ${open ? "pointer-events-none opacity-0" : "opacity-100"}`}
        title="AI Learning Assistant"
      >
        <Bot className="w-6 h-6 text-white" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center">
            {unread}
          </span>
        )}
        <span className="absolute inset-0 rounded-full border-2 border-indigo-400/30 animate-ping" style={{ animationDuration: "2.5s" }} />
      </motion.button>

      {/* CHAT PANEL */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="fixed bottom-6 right-6 z-50 w-[380px] max-w-[calc(100vw-24px)] h-[560px] max-h-[calc(100vh-80px)] flex flex-col rounded-2xl overflow-hidden shadow-2xl shadow-indigo-900/40 border border-white/10"
            style={{ background: "linear-gradient(145deg, rgba(15,12,30,0.98) 0%, rgba(10,8,25,0.98) 100%)" }}
          >
            {/* HEADER */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 shrink-0"
              style={{ background: "linear-gradient(90deg, rgba(109,40,217,0.15) 0%, rgba(79,70,229,0.1) 100%)" }}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-linear-to-tr from-violet-600 to-indigo-600 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">LeetBot</p>
                  <p className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    AI Learning Assistant
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={clearHistory} title="Clear history"
                  className="p-1.5 rounded-lg hover:bg-white/5 text-slate-500 hover:text-slate-300 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => setOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/5 text-slate-500 hover:text-slate-300 transition-colors"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* MESSAGES */}
            <div className="flex-1 overflow-y-auto px-3 py-4 space-y-3 custom-scrollbar">
              {messages.map(msg => (
                <div key={msg.id} className={`flex gap-2 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                  {/* Avatar */}
                  <div className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-[10px] font-bold ${
                    msg.role === "bot"
                      ? "bg-linear-to-tr from-violet-600 to-indigo-600"
                      : "bg-indigo-500/20 border border-indigo-500/30"
                  }`}>
                    {msg.role === "bot" ? <Bot className="w-3 h-3 text-white" /> : <User className="w-3 h-3 text-indigo-300" />}
                  </div>
                  {/* Bubble */}
                  <div className={`max-w-[82%] px-3 py-2.5 rounded-xl text-xs sm:text-sm leading-relaxed font-medium ${
                    msg.role === "user"
                      ? "bg-indigo-600/30 border border-indigo-500/30 text-slate-100 rounded-tr-sm"
                      : "bg-white/4 border border-white/5 text-slate-200 rounded-tl-sm"
                  }`}>
                    {renderContent(msg.content)}
                    <span className="block text-xs text-slate-500 mt-1.5 text-right">
                      {new Date(msg.ts).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                </div>
              ))}

              {/* Typing indicator */}
              {loading && (
                <div className="flex gap-2">
                  <div className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center bg-linear-to-tr from-violet-600 to-indigo-600">
                    <Bot className="w-3 h-3 text-white" />
                  </div>
                  <div className="px-3 py-2.5 bg-white/4 border border-white/5 rounded-xl rounded-tl-sm flex items-center gap-1">
                    {[0, 1, 2].map(i => (
                      <span key={i} className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce"
                        style={{ animationDelay: `${i * 0.15}s` }} />
                    ))}
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* QUICK PROMPTS — only show when few messages */}
            {messages.length <= 2 && (
              <div className="px-3 pb-2 flex flex-wrap gap-1.5 shrink-0">
                {QUICK_PROMPTS.map(prompt => (
                  <button
                    key={prompt}
                    onClick={() => sendMessage(prompt)}
                    className="text-xs font-medium px-3 py-1.5 rounded-full border border-indigo-500/20 bg-indigo-500/5 text-indigo-300 hover:bg-indigo-500/15 hover:border-indigo-500/40 transition-all cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* INPUT BAR */}
            <div className="px-3 pb-3 shrink-0">
              <form onSubmit={e => { e.preventDefault(); sendMessage(); }}
                className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-white/8 bg-white/3 backdrop-blur-sm focus-within:border-indigo-500/40 transition-all"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder="Ask me anything..."
                  className="flex-1 bg-transparent text-sm text-slate-200 placeholder-slate-500 outline-none font-medium"
                />
                <button type="submit" disabled={!input.trim() || loading}
                  className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 disabled:cursor-not-allowed text-white transition-colors cursor-pointer"
                >
                  {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
