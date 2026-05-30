"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { 
  Terminal, 
  Sparkles, 
  GitBranch, 
  BrainCircuit, 
  Zap, 
  ShieldCheck, 
  ArrowRight,
  TrendingUp
} from "lucide-react";

export default function LandingPage() {
  const features = [
    {
      title: "SuperMemo Spaced Repetition",
      desc: "Retain complex algorithmic patterns indefinitely using flashcard rating timelines.",
      icon: BrainCircuit,
      color: "text-indigo-400"
    },
    {
      title: "Monaco Code Workbench",
      desc: "Code inside VS Code editor viewports equipped with syntax hooks and formats.",
      icon: Terminal,
      color: "text-amber-400"
    },
    {
      title: "Git-style Solution Versions",
      desc: "Track solution progression (Brute Force → Better → Optimal) with commit history.",
      icon: GitBranch,
      color: "text-rose-400"
    },
    {
      title: "Live LeetCode Sync Engine",
      desc: "Instantly fetch problem metadata from URLs and sync public profile statistics.",
      icon: Sparkles,
      color: "text-violet-400"
    }
  ];

  return (
    <div className="min-h-screen w-full relative bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))] from-indigo-950 via-slate-950 to-black overflow-y-auto overflow-x-hidden flex flex-col justify-between">
      {/* Background glowing blurs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse-slow pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl animate-pulse-slow pointer-events-none" />

      {/* Header bar */}
      <header className="w-full glass border-b border-white/5 py-4 px-6 md:px-12 flex items-center justify-between select-none">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-linear-to-tr from-violet-600 to-indigo-600 flex items-center justify-center border border-white/10 shadow-lg shadow-indigo-500/20">
            <Terminal className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold tracking-tight text-white text-md">
            Leet<span className="text-indigo-400">Vault</span> Pro
          </span>
        </div>

        <Link href="/login">
          <button className="flex items-center gap-1.5 px-4 py-1.5 border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 text-xs font-semibold rounded-lg transition-all cursor-pointer">
            Console Login
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </Link>
      </header>

      {/* Main hero grid */}
      <main className="max-w-6xl mx-auto px-6 py-12 md:py-20 flex-1 flex flex-col justify-center gap-16">
        
        {/* Title, pitch, buttons */}
        <div className="text-center space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-indigo-500/20 bg-indigo-500/5 text-indigo-400 text-[10px] font-bold uppercase tracking-widest select-none"
          >
            <Zap className="w-3.5 h-3.5 animate-bounce" />
            Ultimate Developer Interview Accelerator
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-4xl md:text-6xl font-extrabold tracking-tight text-white leading-tight"
          >
            Organize, Revise, and Master Your{" "}
            <span className="text-transparent bg-clip-text bg-linear-to-r from-violet-400 via-indigo-400 to-emerald-400">
              LeetCode Solutions
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-slate-400 text-sm md:text-base max-w-2xl mx-auto leading-relaxed"
          >
            LeetVault Pro is a production-grade personal knowledge base engineered specifically for software engineer candidates targeting placements at FAANG companies like Google, Microsoft, and Netflix.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="pt-4 flex items-center justify-center gap-4"
          >
            <Link href="/login">
              <button className="flex items-center gap-2 px-6 py-3 bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-sm font-semibold text-white rounded-xl shadow-lg shadow-indigo-500/20 cursor-pointer active:scale-95 transition-all">
                Launch Workspace
                <ArrowRight className="w-4 h-4" />
              </button>
            </Link>
          </motion.div>
        </div>

        {/* Dynamic feature grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pt-6 select-none">
          {features.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 * idx + 0.3 }}
                className="glass-premium rounded-xl p-5 border border-white/5 flex flex-col justify-between hover:border-white/10 transition-all hover:-translate-y-1 relative"
              >
                <div className="space-y-3">
                  <div className={`p-2.5 bg-white/2 border border-white/5 rounded-lg w-fit ${feat.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-100">{feat.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{feat.desc}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </main>

      {/* Footer bar */}
      <footer className="w-full py-6 text-center border-t border-white/5 text-[10px] text-slate-500 font-semibold tracking-wider uppercase select-none">
        <span>© {new Date().getFullYear()} LeetVault Pro. All rights reserved. Portfolio grade technical showcase.</span>
      </footer>
    </div>
  );
}
