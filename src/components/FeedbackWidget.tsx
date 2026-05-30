"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquarePlus, X, Send, CheckCircle2, Bug, Lightbulb, MessageCircle, Loader2 } from "lucide-react";
import { useVaultStore } from "@/store/useVaultStore";
import { toast } from "sonner";

type FeedbackType = "bug" | "feature" | "general";

const FEEDBACK_TYPES = [
  { id: "bug" as FeedbackType, label: "Bug Report", icon: Bug, color: "text-rose-400 bg-rose-500/10 border-rose-500/20" },
  { id: "feature" as FeedbackType, label: "Feature Request", icon: Lightbulb, color: "text-amber-400 bg-amber-500/10 border-amber-500/20" },
  { id: "general" as FeedbackType, label: "General", icon: MessageCircle, color: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20" }
];

const APP_VERSION = "1.0.0";

export function FeedbackWidget() {
  const [open, setOpen] = useState(false);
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

    const feedbackData = {
      id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      type,
      message: message.trim(),
      email: anonymous ? "" : (email.trim() || user?.email || ""),
      userId: anonymous ? "anonymous" : (user?.id || "anonymous"),
      displayName: anonymous ? "Anonymous" : (user?.displayName || "Unknown"),
      metadata: {
        browser: typeof navigator !== "undefined" ? navigator.userAgent : "unknown",
        screenSize: typeof window !== "undefined" ? `${window.screen.width}x${window.screen.height}` : "unknown",
        viewportSize: typeof window !== "undefined" ? `${window.innerWidth}x${window.innerHeight}` : "unknown",
        pageUrl: typeof window !== "undefined" ? window.location.pathname : "unknown",
        timestamp: new Date().toISOString(),
        appVersion: APP_VERSION,
        storageMode: isFirebaseMode ? "firebase" : "local",
        platform: typeof navigator !== "undefined" ? navigator.platform : "unknown"
      },
      createdAt: Date.now()
    };

    try {
      if (isFirebaseMode) {
        const { db } = await import("@/lib/firebase");
        const { collection, addDoc } = await import("firebase/firestore");
        if (db) await addDoc(collection(db, "feedback"), feedbackData);
      }
    } catch { console.warn("Firestore feedback write failed, saving to localStorage"); }

    try {
      const existing = JSON.parse(localStorage.getItem("leetvault_feedback") || "[]");
      existing.push(feedbackData);
      localStorage.setItem("leetvault_feedback", JSON.stringify(existing.slice(-20)));
    } catch {}

    setSubmitting(false);
    setSubmitted(true);

    setTimeout(() => {
      setSubmitted(false);
      setOpen(false);
      setMessage("");
      setEmail("");
      setType("general");
      setAnonymous(false);
      toast.success("Thank you for your feedback!");
    }, 2500);
  };

  return (
    <>
      {/* FLOATING FEEDBACK BUTTON */}
      <motion.button
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen(true)}
        className={`fixed bottom-[86px] right-6 z-50 w-10 h-10 rounded-full bg-slate-800/90 hover:bg-slate-700 border border-white/10 shadow-lg shadow-black/40 flex items-center justify-center cursor-pointer backdrop-blur-sm transition-all ${open ? "pointer-events-none opacity-0" : "opacity-100"}`}
        title="Send Feedback"
      >
        <MessageSquarePlus className="w-4 h-4 text-emerald-400" />
      </motion.button>

      {/* FEEDBACK MODAL */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
            style={{ background: "rgba(0,0,0,0.6)" }}
            onClick={() => !submitting && setOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 40, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-white/10 shadow-2xl shadow-black/60 overflow-hidden"
              style={{ background: "linear-gradient(145deg, rgba(13,10,28,0.99) 0%, rgba(9,8,22,0.99) 100%)" }}
            >
              {/* HEADER */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                    <MessageSquarePlus className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Send Feedback</p>
                    <p className="text-xs text-slate-400 mt-0.5">Help us improve LeetVault Pro</p>
                  </div>
                </div>
                <button
                  onClick={() => setOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/5 text-slate-500 hover:text-slate-300 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* CONTENT */}
              {submitted ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center justify-center py-14 px-6 gap-4"
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", delay: 0.1 }}
                    className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center"
                  >
                    <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                  </motion.div>
                  <div className="text-center">
                    <p className="text-base font-bold text-white">Thank you! 🙏</p>
                    <p className="text-sm text-slate-400 mt-1">Your feedback has been received and logged.</p>
                  </div>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="p-5 space-y-5">
                  {/* TYPE SELECTOR */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Feedback Type
                    </label>
                    <div className="flex gap-2">
                      {FEEDBACK_TYPES.map(ft => {
                        const Icon = ft.icon;
                        return (
                          <button
                            key={ft.id}
                            type="button"
                            onClick={() => setType(ft.id)}
                            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                              type === ft.id ? ft.color : "border-white/8 text-slate-500 bg-white/2 hover:border-white/15 hover:text-slate-300"
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5 shrink-0" />
                            <span className="hidden sm:inline">{ft.label}</span>
                            <span className="sm:hidden">{ft.label.split(" ")[0]}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* MESSAGE */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Message <span className="text-rose-400">*</span>
                    </label>
                    <textarea
                      required
                      value={message}
                      onChange={e => setMessage(e.target.value)}
                      placeholder={
                        type === "bug" ? "Describe what happened and steps to reproduce it..." :
                        type === "feature" ? "Describe the feature you'd like and why it would help..." :
                        "Share your thoughts, suggestions, or questions..."
                      }
                      rows={4}
                      className="w-full px-3.5 py-3 rounded-xl text-sm text-slate-200 glass-input outline-none resize-none placeholder-slate-600 leading-relaxed"
                    />
                  </div>

                  {/* EMAIL */}
                  {!anonymous && (
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Contact Email <span className="text-slate-600 font-normal normal-case">(optional)</span>
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder={user?.email || "your@email.com"}
                        className="w-full px-3.5 py-2.5 rounded-xl text-sm text-slate-200 glass-input outline-none placeholder-slate-600"
                      />
                    </div>
                  )}

                  {/* ANONYMOUS TOGGLE */}
                  <div className="flex items-center justify-between py-1">
                    <div>
                      <p className="text-sm font-semibold text-slate-200">Send anonymously</p>
                      <p className="text-xs text-slate-500 mt-0.5">Your name and email won&apos;t be attached</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAnonymous(!anonymous)}
                      className={`w-11 h-6 rounded-full transition-all relative shrink-0 ${anonymous ? "bg-indigo-600" : "bg-white/10"}`}
                    >
                      <span className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all ${anonymous ? "left-[26px]" : "left-1"}`} />
                    </button>
                  </div>

                  {/* METADATA NOTICE */}
                  <p className="text-xs text-slate-500 leading-relaxed bg-white/2 border border-white/5 rounded-xl px-3.5 py-2.5">
                    📎 We automatically attach browser info, screen size, current page, and app version to help diagnose issues faster.
                  </p>

                  {/* SUBMIT */}
                  <button
                    type="submit"
                    disabled={!message.trim() || submitting}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-linear-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-bold text-white rounded-xl transition-all cursor-pointer"
                  >
                    {submitting ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</>
                    ) : (
                      <><Send className="w-4 h-4" /> Send Feedback</>
                    )}
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
