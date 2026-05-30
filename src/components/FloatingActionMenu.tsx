"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, Bot, MessageSquarePlus, HelpCircle, Sparkles } from "lucide-react";
import { usePathname } from "next/navigation";
import Link from "next/link";

// Sub-widget imports
import { ChatPanel } from "@/components/ChatPanel";
import { HelpPanel } from "@/components/HelpPanel";
import { FeedbackPanel } from "@/components/FeedbackPanel";

type ActivePanel = "chat" | "help" | "feedback" | null;

const fabItems = [
  {
    id: "chat" as const,
    label: "AI LeetBot",
    icon: Bot,
    color: "from-violet-600 to-indigo-600",
    shadow: "shadow-indigo-600/30",
    border: "border-indigo-500/40",
  },
  {
    id: "feedback" as const,
    label: "Send Feedback",
    icon: MessageSquarePlus,
    color: "from-emerald-600 to-teal-600",
    shadow: "shadow-emerald-600/30",
    border: "border-emerald-500/40",
  },
  {
    id: "help" as const,
    label: "Page Help",
    icon: HelpCircle,
    color: "from-slate-700 to-slate-600",
    shadow: "shadow-slate-900/40",
    border: "border-white/10",
  },
];

export function FloatingActionMenu() {
  const [open, setOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [chatUnread, setChatUnread] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  // Close menu when a panel opens
  const handleItemClick = (id: ActivePanel) => {
    setOpen(false);
    setActivePanel(prev => prev === id ? null : id);
    if (id === "chat") setChatUnread(0);
  };

  const closePanel = () => setActivePanel(null);

  return (
    <div ref={menuRef} className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">

      {/* === PANELS === */}
      <AnimatePresence>
        {activePanel === "chat" && (
          <ChatPanel key="chat" onClose={closePanel} onUnread={(n: number) => setChatUnread(prev => prev + n)} />
        )}
        {activePanel === "help" && (
          <HelpPanel key="help" onClose={closePanel} />
        )}
        {activePanel === "feedback" && (
          <FeedbackPanel key="feedback" onClose={closePanel} />
        )}
      </AnimatePresence>

      {/* === FAB ITEMS (fan-out upward) === */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-end gap-2.5 mb-1"
          >
            {fabItems.map((item, i) => {
              const Icon = item.icon;
              const isActive = activePanel === item.id;
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 20, scale: 0.8 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 15, scale: 0.8 }}
                  transition={{ type: "spring", stiffness: 400, damping: 28, delay: i * 0.05 }}
                  className="flex items-center gap-3"
                >
                  {/* Label */}
                  <motion.span
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 + 0.05 }}
                    className="text-xs font-semibold text-slate-200 bg-slate-900/90 backdrop-blur-sm border border-white/10 px-2.5 py-1 rounded-lg shadow-lg whitespace-nowrap"
                  >
                    {item.label}
                  </motion.span>

                  {/* Button */}
                  <button
                    onClick={() => handleItemClick(item.id)}
                    className={`w-11 h-11 rounded-full flex items-center justify-center border shadow-lg cursor-pointer transition-all ${item.border} ${item.shadow} ${
                      isActive
                        ? `bg-linear-to-tr ${item.color} scale-110`
                        : `bg-linear-to-tr ${item.color} hover:scale-105 opacity-90 hover:opacity-100`
                    }`}
                  >
                    <Icon className="w-5 h-5 text-white" />
                    {item.id === "chat" && chatUnread > 0 && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-[9px] font-black text-white flex items-center justify-center">
                        {chatUnread}
                      </span>
                    )}
                  </button>
                </motion.div>
              );
            })}

            {/* Quick Add Solution link */}
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.8 }}
              transition={{ type: "spring", stiffness: 400, damping: 28, delay: fabItems.length * 0.05 }}
              className="flex items-center gap-3"
            >
              <motion.span
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: fabItems.length * 0.05 + 0.05 }}
                className="text-xs font-semibold text-slate-200 bg-slate-900/90 backdrop-blur-sm border border-white/10 px-2.5 py-1 rounded-lg shadow-lg whitespace-nowrap"
              >
                Quick Add Solution
              </motion.span>
              <Link href="/problems/new" onClick={() => setOpen(false)}>
                <div className="w-11 h-11 rounded-full flex items-center justify-center border border-violet-500/40 bg-linear-to-tr from-violet-600 to-pink-600 shadow-lg shadow-violet-600/30 hover:scale-105 transition-all cursor-pointer">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
              </Link>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* === MAIN FAB BUTTON === */}
      <motion.button
        whileTap={{ scale: 0.92 }}
        onClick={() => {
          if (activePanel) { setActivePanel(null); setOpen(false); }
          else setOpen(prev => !prev);
        }}
        className="relative w-14 h-14 rounded-full bg-linear-to-tr from-violet-600 to-indigo-600 shadow-xl shadow-indigo-600/40 flex items-center justify-center border border-white/15 cursor-pointer"
      >
        <motion.div
          animate={{ rotate: open || activePanel ? 45 : 0 }}
          transition={{ type: "spring", stiffness: 400, damping: 25 }}
        >
          {activePanel ? <X className="w-6 h-6 text-white" /> : <Plus className="w-6 h-6 text-white" />}
        </motion.div>

        {/* Pulse ring when closed */}
        {!open && !activePanel && (
          <span className="absolute inset-0 rounded-full border-2 border-indigo-400/25 animate-ping" style={{ animationDuration: "2.5s" }} />
        )}

        {/* Unread badge */}
        {chatUnread > 0 && !activePanel && (
          <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-500 text-[10px] font-black text-white flex items-center justify-center">
            {chatUnread}
          </span>
        )}
      </motion.button>
    </div>
  );
}
