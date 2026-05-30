"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useVaultStore } from "@/store/useVaultStore";
import { 
  Search, 
  Code, 
  Calendar, 
  Folder, 
  PieChart, 
  Moon, 
  Sun, 
  PlusCircle, 
  CornerDownLeft,
  X
} from "lucide-react";

export function CommandPalette() {
  const router = useRouter();
  const isOpen = useVaultStore((state) => state.commandPaletteOpen);
  const setIsOpen = useVaultStore((state) => state.setCommandPaletteOpen);
  const solutions = useVaultStore((state) => state.solutions);
  const theme = useVaultStore((state) => state.theme);
  const setTheme = useVaultStore((state) => state.setTheme);

  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery("");
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Click outside to close
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isOpen, setIsOpen]);

  // Command lists
  const navCommands = [
    { type: "nav", title: "Go to Dashboard", href: "/dashboard", icon: PieChart, subtitle: "View streaks, heatmap, and recent history" },
    { type: "nav", title: "Problems Catalog", href: "/problems", icon: Code, subtitle: "Browse saved coding solutions" },
    { type: "nav", title: "Revision Spaced repetition", href: "/revision", icon: Calendar, subtitle: "SRS card deck review" },
    { type: "nav", title: "Study Tracks & Collections", href: "/collections", icon: Folder, subtitle: "FAANG preparation boards" },
    { type: "nav", title: "Create New Solution", href: "/problems/new", icon: PlusCircle, subtitle: "Add code details using Monaco editor" },
  ];

  const utilityCommands = [
    { type: "theme", title: "Switch to Dark Mode", action: () => setTheme("dark"), icon: Moon, subtitle: "Default premium coding theme" },
    { type: "theme", title: "Switch to Light Mode", action: () => setTheme("light"), icon: Sun, subtitle: "Sleek bright contrast visualizer" },
  ];

  // Filter items based on query
  const filteredSolutions = query
    ? solutions
        .filter((sol) =>
          sol.problemTitle.toLowerCase().includes(query.toLowerCase()) ||
          sol.topicTags.some(t => t.toLowerCase().includes(query.toLowerCase())) ||
          sol.difficulty.toLowerCase().startsWith(query.toLowerCase())
        )
        .slice(0, 4)
        .map((sol) => ({
          type: "solution",
          title: `${sol.problemNumber}. ${sol.problemTitle}`,
          subtitle: `${sol.difficulty} • ${sol.programmingLanguage}`,
          icon: Code,
          action: () => router.push(`/problems/${sol.id}`)
        }))
    : [];

  const matchedNav = navCommands.filter(c => 
    c.title.toLowerCase().includes(query.toLowerCase()) || 
    c.subtitle.toLowerCase().includes(query.toLowerCase())
  );

  const matchedUtil = utilityCommands.filter(c => 
    c.title.toLowerCase().includes(query.toLowerCase())
  );

  // Combine items
  const allItems = [...filteredSolutions, ...matchedNav, ...matchedUtil];

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % allItems.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + allItems.length) % allItems.length);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (allItems[selectedIndex]) {
          triggerAction(allItems[selectedIndex]);
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, selectedIndex, allItems]);

  const triggerAction = (item: any) => {
    if (item.href) {
      router.push(item.href);
    } else if (item.action) {
      item.action();
    }
    setIsOpen(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-start justify-center pt-[15vh] p-4"
        >
          <motion.div
            initial={{ y: -15, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: -15, scale: 0.98 }}
            transition={{ type: "spring", duration: 0.3 }}
            ref={containerRef}
            className="w-full max-w-xl glass-premium rounded-xl shadow-2xl relative overflow-hidden border border-white/10"
          >
            <div className="absolute top-0 left-0 w-full h-px bg-linear-to-r from-transparent via-violet-500/30 to-transparent" />
            
            {/* Input Bar */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/5 relative">
              <Search className="w-5 h-5 text-slate-500" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                placeholder="Type a command or search solutions..."
                className="flex-1 bg-transparent border-none outline-none text-slate-100 placeholder-slate-500 text-sm"
              />
              <button 
                onClick={() => setIsOpen(false)}
                className="p-1 rounded hover:bg-white/5 text-slate-500 hover:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content Lists */}
            <div className="max-h-[360px] overflow-y-auto custom-scrollbar p-2 space-y-4">
              {allItems.length > 0 ? (
                <div>
                  <div className="px-3 py-1.5 text-[10px] font-bold tracking-widest text-slate-500 uppercase">
                    {query ? "Search Results" : "Default Actions & Commands"}
                  </div>

                  <div className="space-y-0.5 mt-1">
                    {allItems.map((item, idx) => {
                      const isSelected = idx === selectedIndex;
                      const Icon = item.icon;

                      return (
                        <div
                          key={item.title + "-" + idx}
                          onClick={() => triggerAction(item)}
                          className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all ${
                            isSelected 
                              ? "bg-indigo-500/10 text-white border-l-2 border-indigo-500" 
                              : "text-slate-300 hover:bg-white/2 hover:text-slate-200"
                          }`}
                        >
                          <div className="flex items-center gap-3 overflow-hidden">
                            <div className={`p-1.5 rounded-lg ${
                              isSelected ? "bg-indigo-500/20 text-indigo-400" : "bg-white/2 text-slate-400"
                            }`}>
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="overflow-hidden">
                              <p className="text-xs font-semibold truncate">{item.title}</p>
                              <p className="text-[10px] text-slate-500 truncate mt-0.5">{item.subtitle}</p>
                            </div>
                          </div>

                          {isSelected && (
                            <div className="flex items-center gap-1 text-[10px] text-indigo-400 font-bold uppercase tracking-wider">
                              Run
                              <CornerDownLeft className="w-3 h-3" />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-xs text-slate-500 font-medium">No results found for &ldquo;{query}&rdquo;</p>
                  <p className="text-[10px] text-slate-600 mt-1">Try typing another topic or problem difficulty name.</p>
                </div>
              )}
            </div>

            {/* Bottom Keyboard Guide */}
            <div className="px-4 py-2 bg-slate-900/50 border-t border-white/5 flex items-center justify-between text-[9px] text-slate-500 font-semibold tracking-wider uppercase">
              <div className="flex items-center gap-4">
                <span>↑↓ Navigate</span>
                <span>↵ Select</span>
              </div>
              <span>Esc close console</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
