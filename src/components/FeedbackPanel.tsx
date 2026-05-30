"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { X, Send, CheckCircle2, Bug, Lightbulb, MessageCircle, Loader2 } from "lucide-react";
import { useVaultStore } from "@/store/useVaultStore";
import { toast } from "sonner";

type FeedbackType = "bug" | "feature" | "general";
const TYPES = [
  { id: "bug" as FeedbackType, label: "Bug", icon: Bug, color: "text-rose-400 bg-rose-500/10 border-rose-500/20" },
  { id: "feature" as FeedbackType, label: "Feature", icon: Lightbulb, color: "text-amber-400 bg-amber-500/10 border-amber-500/20" },
  { id: "general" as FeedbackType, label: "General", icon: MessageCircle, color: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20" }
];

export function FeedbackPanel({ onClose }: { onClose: () => void }) {
  const [type, setType] = useState<FeedbackType>("general");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const user = useVaultStore(s => s.user);
  const isFirebaseMode = useVaultStore(s => s.isFirebaseMode);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSubmitting(true);
    const data = {
      id: `fb_${Date.now()}`, type, message: message.trim(),
      email: anonymous ? "" : (email.trim() || user?.email || ""),
      userId: anonymous ? "anonymous" : (user?.id || "anonymous"),
      displayName: anonymous ? "Anonymous" : (user?.displayName || "Unknown"),
      metadata: { browser: navigator.userAgent, screenSize: `${window.screen.width}x${window.screen.height}`, pageUrl: window.location.pathname, timestamp: new Date().toISOString(), appVersion: "1.0.0", storageMode: isFirebaseMode ? "firebase" : "local" },
      createdAt: Date.now()
    };
    try {
      if (isFirebaseMode) { const { db } = await import("@/lib/firebase"); const { collection, addDoc } = await import("firebase/firestore"); if (db) await addDoc(collection(db, "feedback"), data); }
    } catch {}
    try { const e = JSON.parse(localStorage.getItem("leetvault_feedback") || "[]"); e.push(data); localStorage.setItem("leetvault_feedback", JSON.stringify(e.slice(-20))); } catch {}
    setSubmitting(false); setSubmitted(true);
    setTimeout(() => { setSubmitted(false); onClose(); setMessage(""); setEmail(""); setType("general"); setAnonymous(false); toast.success("Thank you for your feedback!"); }, 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      className="w-[360px] max-w-[calc(100vw-24px)] rounded-2xl border border-white/10 shadow-2xl shadow-black/60 overflow-hidden"
      style={{ background: "linear-gradient(145deg, rgba(13,10,28,0.99) 0%, rgba(9,8,22,0.99) 100%)" }}
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
        <div>
          <p className="text-sm font-bold text-white">Send Feedback</p>
          <p className="text-xs text-slate-400 mt-0.5">Help us improve LeetVault Pro</p>
        </div>
        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/5 text-slate-500 hover:text-slate-300 transition-colors"><X className="w-4 h-4" /></button>
      </div>

      {submitted ? (
        <div className="flex flex-col items-center justify-center py-12 px-6 gap-4">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.1 }} className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center"><CheckCircle2 className="w-7 h-7 text-emerald-400" /></motion.div>
          <div className="text-center"><p className="text-base font-bold text-white">Thank you! 🙏</p><p className="text-sm text-slate-400 mt-1">Feedback received and logged.</p></div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Type</label>
            <div className="flex gap-2">
              {TYPES.map(ft => { const Icon = ft.icon; return (
                <button key={ft.id} type="button" onClick={() => setType(ft.id)} className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${type === ft.id ? ft.color : "border-white/8 text-slate-500 bg-white/2 hover:border-white/15 hover:text-slate-300"}`}>
                  <Icon className="w-3.5 h-3.5" />{ft.label}
                </button>
              ); })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Message <span className="text-rose-400">*</span></label>
            <textarea required value={message} onChange={e => setMessage(e.target.value)} placeholder="Describe your feedback..." rows={3} className="w-full px-3.5 py-3 rounded-xl text-sm text-slate-200 glass-input outline-none resize-none placeholder-slate-600 leading-relaxed" />
          </div>

          {!anonymous && (
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Email <span className="text-slate-600 font-normal normal-case">(optional)</span></label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder={user?.email || "your@email.com"} className="w-full px-3.5 py-2.5 rounded-xl text-sm text-slate-200 glass-input outline-none placeholder-slate-600" />
            </div>
          )}

          <div className="flex items-center justify-between py-0.5">
            <div><p className="text-sm font-semibold text-slate-200">Anonymous</p><p className="text-xs text-slate-500">No name or email attached</p></div>
            <button type="button" onClick={() => setAnonymous(!anonymous)} className={`w-11 h-6 rounded-full transition-all relative shrink-0 ${anonymous ? "bg-indigo-600" : "bg-white/10"}`}>
              <span className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all ${anonymous ? "left-[26px]" : "left-1"}`} />
            </button>
          </div>

          <button type="submit" disabled={!message.trim() || submitting} className="w-full flex items-center justify-center gap-2 py-3 bg-linear-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-40 text-sm font-bold text-white rounded-xl transition-all cursor-pointer">
            {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</> : <><Send className="w-4 h-4" /> Send Feedback</>}
          </button>
        </form>
      )}
    </motion.div>
  );
}
