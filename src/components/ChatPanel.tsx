"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion } from "framer-motion";
import { Bot, User, Sparkles, Loader2, Trash2, ChevronDown, Send } from "lucide-react";
import { useVaultStore } from "@/store/useVaultStore";
import { getChatbotResponseAction } from "@/actions/chat-actions";

interface Message { id: string; role: "user" | "bot"; content: string; ts: number; }
const STORAGE_KEY = "leetvault_chat_history";
const QUICK_PROMPTS = ["What should I revise today?", "Suggest problems for my weak topics", "Explain sliding window", "How do I prep for Google?"];

export function ChatPanel({ onClose, onUnread }: { onClose: () => void; onUnread?: (n: number) => void }) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const solutions = useVaultStore(s => s.solutions);
  const revisions = useVaultStore(s => s.revisions);
  const user = useVaultStore(s => s.user);

  const chatContext = useMemo(() => {
    const now = Date.now();
    const overdueRevisions = revisions.filter(r => r.dueDate <= now && r.status !== "Mastered").length;
    const masteredCount = revisions.filter(r => r.status === "Mastered").length;
    const topicCounts: Record<string, number> = {};
    solutions.forEach(s => s.topicTags.forEach(t => { topicCounts[t] = (topicCounts[t] || 0) + 1; }));
    const sorted = Object.entries(topicCounts).sort((a, b) => b[1] - a[1]);
    return {
      totalSolved: solutions.length,
      weakestTopic: sorted[sorted.length - 1]?.[0] || "Dynamic Programming",
      strongestTopic: sorted[0]?.[0] || "Arrays",
      overdueRevisions, masteredCount,
      companyGoal: user?.companyGoals?.[0] || "All",
      currentStreak: user?.streak?.current || 0,
      recentProblems: solutions.slice(-5).map(s => s.problemTitle)
    };
  }, [solutions, revisions, user]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setMessages(JSON.parse(raw).slice(-50));
      else setMessages([{ id: "welcome", role: "bot", content: `Hi! I'm **LeetBot** 🤖 — your AI learning assistant.\n\n**${chatContext.totalSolved} solved**, **${chatContext.currentStreak}-day streak**, weakest in **${chatContext.weakestTopic}**.\n\nAsk me anything!`, ts: Date.now() }]);
    } catch {}
  }, []);

  useEffect(() => {
    if (messages.length > 0) localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  }, [messages]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);
  useEffect(() => { setTimeout(() => inputRef.current?.focus(), 100); }, []);

  const sendMessage = async (text?: string) => {
    const msgText = (text || input).trim();
    if (!msgText || loading) return;
    setInput("");
    setMessages(prev => [...prev, { id: Date.now().toString(), role: "user", content: msgText, ts: Date.now() }]);
    setLoading(true);
    try {
      const { reply } = await getChatbotResponseAction(msgText, chatContext);
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: "bot", content: reply, ts: Date.now() }]);
    } catch {
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: "bot", content: "Sorry, I ran into an issue. Please try again!", ts: Date.now() }]);
    } finally { setLoading(false); }
  };

  const renderContent = (content: string) => content.split("\n").map((line, i) => {
    const formatted = line
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/`(.*?)`/g, "<code class=\"bg-white/10 px-1.5 py-0.5 rounded text-xs font-mono\">$1</code>");
    return <span key={i} className={`block ${line.startsWith("•") || line.startsWith("-") ? "pl-2" : ""} ${i > 0 && line === "" ? "mt-1.5" : ""}`} dangerouslySetInnerHTML={{ __html: formatted }} />;
  });

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.92, y: 20 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      className="w-[380px] max-w-[calc(100vw-24px)] h-[520px] max-h-[calc(100vh-120px)] flex flex-col rounded-2xl overflow-hidden shadow-2xl shadow-indigo-900/40 border border-white/10"
      style={{ background: "linear-gradient(145deg, rgba(15,12,30,0.98) 0%, rgba(10,8,25,0.98) 100%)" }}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 shrink-0" style={{ background: "linear-gradient(90deg, rgba(109,40,217,0.15) 0%, rgba(79,70,229,0.1) 100%)" }}>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-linear-to-tr from-violet-600 to-indigo-600 flex items-center justify-center"><Bot className="w-4 h-4 text-white" /></div>
          <div>
            <p className="text-sm font-bold text-white">LeetBot</p>
            <p className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />AI Learning Assistant
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => { localStorage.removeItem(STORAGE_KEY); setMessages([{ id: "reset", role: "bot", content: "Chat cleared. How can I help?", ts: Date.now() }]); }} className="p-1.5 rounded-lg hover:bg-white/5 text-slate-500 hover:text-slate-300 transition-colors" title="Clear history"><Trash2 className="w-3.5 h-3.5" /></button>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/5 text-slate-500 hover:text-slate-300 transition-colors"><ChevronDown className="w-4 h-4" /></button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-3 custom-scrollbar">
        {messages.map(msg => (
          <div key={msg.id} className={`flex gap-2 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
            <div className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center ${msg.role === "bot" ? "bg-linear-to-tr from-violet-600 to-indigo-600" : "bg-indigo-500/20 border border-indigo-500/30"}`}>
              {msg.role === "bot" ? <Bot className="w-3 h-3 text-white" /> : <User className="w-3 h-3 text-indigo-300" />}
            </div>
            <div className={`max-w-[82%] px-3 py-2.5 rounded-xl text-xs sm:text-sm leading-relaxed ${msg.role === "user" ? "bg-indigo-600/30 border border-indigo-500/30 text-slate-100 rounded-tr-sm" : "bg-white/4 border border-white/5 text-slate-200 rounded-tl-sm"}`}>
              {renderContent(msg.content)}
              <span className="block text-xs text-slate-500 mt-1.5 text-right">{new Date(msg.ts).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</span>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex gap-2">
            <div className="w-6 h-6 rounded-full shrink-0 bg-linear-to-tr from-violet-600 to-indigo-600 flex items-center justify-center"><Bot className="w-3 h-3 text-white" /></div>
            <div className="px-3 py-2.5 bg-white/4 border border-white/5 rounded-xl flex items-center gap-1">
              {[0,1,2].map(i => <span key={i} className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: `${i*0.15}s` }} />)}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {messages.length <= 2 && (
        <div className="px-3 pb-2 flex flex-wrap gap-1.5 shrink-0">
          {QUICK_PROMPTS.map(p => (
            <button key={p} onClick={() => sendMessage(p)} className="text-xs font-medium px-3 py-1.5 rounded-full border border-indigo-500/20 bg-indigo-500/5 text-indigo-300 hover:bg-indigo-500/15 hover:border-indigo-500/40 transition-all cursor-pointer">{p}</button>
          ))}
        </div>
      )}

      <div className="px-3 pb-3 shrink-0">
        <form onSubmit={e => { e.preventDefault(); sendMessage(); }} className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-white/8 bg-white/3 focus-within:border-indigo-500/40 transition-all">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
          <input ref={inputRef} type="text" value={input} onChange={e => setInput(e.target.value)} placeholder="Ask me anything..." className="flex-1 bg-transparent text-sm text-slate-200 placeholder-slate-500 outline-none" />
          <button type="submit" disabled={!input.trim() || loading} className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 text-white transition-colors cursor-pointer">
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          </button>
        </form>
      </div>
    </motion.div>
  );
}
