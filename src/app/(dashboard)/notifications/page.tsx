"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useVaultStore } from "@/store/useVaultStore";
import {
  Bell, Brain, Trophy, Flame, TrendingUp, BookOpen,
  AlertCircle, CheckCircle2, ChevronRight, Calendar,
  Sparkles, Target, Clock
} from "lucide-react";

interface Notification {
  id: string;
  type: "revision" | "achievement" | "streak" | "weekly" | "tip" | "system";
  title: string;
  body: string;
  href?: string;
  priority: "high" | "medium" | "low";
  time: string;
  icon: React.ElementType;
  iconColor: string;
  iconBg: string;
}

export default function NotificationsPage() {
  const solutions = useVaultStore(s => s.solutions);
  const revisions = useVaultStore(s => s.revisions);
  const user = useVaultStore(s => s.user);

  const now = Date.now();

  const notifications = useMemo<Notification[]>(() => {
    const notifs: Notification[] = [];

    // 1. OVERDUE REVISIONS (high priority)
    const overdueRevisions = revisions.filter(r => r.dueDate <= now && r.status !== "Mastered");
    if (overdueRevisions.length > 0) {
      const mostOverdue = [...overdueRevisions].sort((a, b) => a.dueDate - b.dueDate)[0];
      const sol = solutions.find(s => s.id === mostOverdue.solutionId);
      const daysOverdue = Math.floor((now - mostOverdue.dueDate) / (1000 * 60 * 60 * 24));
      notifs.push({
        id: "overdue-main",
        type: "revision",
        title: `${overdueRevisions.length} Revision${overdueRevisions.length > 1 ? "s" : ""} Overdue`,
        body: `"${sol?.problemTitle || "Unknown"}" is ${daysOverdue} day${daysOverdue > 1 ? "s" : ""} overdue. Memory decay is accelerating — review now!`,
        href: "/revision",
        priority: "high",
        time: "Now",
        icon: Brain,
        iconColor: "text-rose-400",
        iconBg: "bg-rose-500/10 border-rose-500/20"
      });
    }

    // 2. DUE TODAY (medium)
    const dueToday = revisions.filter(r => {
      const dueDate = new Date(r.dueDate);
      const today = new Date();
      return dueDate.toDateString() === today.toDateString() && r.status !== "Mastered";
    });
    if (dueToday.length > 0 && overdueRevisions.length === 0) {
      notifs.push({
        id: "due-today",
        type: "revision",
        title: `${dueToday.length} Review${dueToday.length > 1 ? "s" : ""} Due Today`,
        body: `You have ${dueToday.length} scheduled SRS review${dueToday.length > 1 ? "s" : ""} today. Complete them to maintain your retention curve.`,
        href: "/revision",
        priority: "medium",
        time: "Today",
        icon: Calendar,
        iconColor: "text-amber-400",
        iconBg: "bg-amber-500/10 border-amber-500/20"
      });
    }

    // 3. STREAK MILESTONE (high if milestone)
    const streak = user?.streak?.current || 0;
    if (streak > 0) {
      const milestones = [3, 7, 14, 21, 30, 60, 100, 365];
      const hit = milestones.find(m => streak === m);
      if (hit) {
        notifs.push({
          id: `streak-${hit}`,
          type: "streak",
          title: `🔥 ${hit}-Day Streak Milestone!`,
          body: `Incredible! You've maintained a ${hit}-day coding streak. Consistency is what separates good developers from great ones.`,
          priority: "high",
          time: "Today",
          icon: Flame,
          iconColor: "text-orange-400",
          iconBg: "bg-orange-500/10 border-orange-500/20"
        });
      } else if (streak > 0) {
        notifs.push({
          id: "streak-active",
          type: "streak",
          title: `${streak}-Day Streak Active 🔥`,
          body: `You're on a roll! Keep your streak alive — solve at least one problem today.`,
          href: "/problems/new",
          priority: "low",
          time: "Today",
          icon: Flame,
          iconColor: "text-orange-400",
          iconBg: "bg-orange-500/10 border-orange-500/20"
        });
      }
    }

    // 4. ACHIEVEMENTS
    const achievementChecks = [
      { id: "first-solve", title: "🏆 Achievement: First Solution!", body: "You've added your first solution to LeetVault Pro. The journey of a thousand problems begins!", threshold: 1 },
      { id: "ten-solves", title: "🏆 Achievement: 10 Problems Solved", body: "Double digits! You're building real momentum. Keep the consistency going.", threshold: 10 },
      { id: "twenty-five-solves", title: "🏆 Achievement: 25 Problems Solved", body: "25 problems solved! You're approaching Blind 75 territory. Great milestone.", threshold: 25 },
      { id: "fifty-solves", title: "🏆 Achievement: 50 Problems Solved", body: "Half century! 50 problems solved is a serious LeetCode achievement. You're interview-ready.", threshold: 50 },
      { id: "hundred-solves", title: "🏆 Achievement: 100 Problems Solved!", body: "LEGENDARY! 100 problems solved. You are now in the top tier of interview candidates.", threshold: 100 }
    ];

    achievementChecks.forEach(ach => {
      if (solutions.length >= ach.threshold) {
        notifs.push({
          id: ach.id,
          type: "achievement",
          title: ach.title,
          body: ach.body,
          href: `/portfolio/${user?.username || user?.id}`,
          priority: "medium",
          time: "Milestone",
          icon: Trophy,
          iconColor: "text-yellow-400",
          iconBg: "bg-yellow-500/10 border-yellow-500/20"
        });
      }
    });

    // 5. WEEKLY AI REPORT (computed, appears on Mondays)
    const dayOfWeek = new Date().getDay(); // 0 = Sunday, 1 = Monday
    const lastWeekSolutions = solutions.filter(s => {
      const d = new Date(s.createdAt);
      const diff = (now - d.getTime()) / (1000 * 60 * 60 * 24);
      return diff <= 7;
    });

    if (lastWeekSolutions.length > 0) {
      const topicCounts: Record<string, number> = {};
      solutions.forEach(s => s.topicTags.forEach(t => { topicCounts[t] = (topicCounts[t] || 0) + 1; }));
      const sorted = Object.entries(topicCounts).sort((a, b) => b[1] - a[1]);
      const strongest = sorted[0]?.[0] || "Arrays";
      const weakest = sorted[sorted.length - 1]?.[0] || "Dynamic Programming";

      notifs.push({
        id: "weekly-report",
        type: "weekly",
        title: "📊 Weekly AI Learning Report",
        body: `Last 7 days: ${lastWeekSolutions.length} problems solved. Strongest: ${strongest} ✅. Needs work: ${weakest} ⚠️. Check your Analytics for the full breakdown.`,
        href: "/analytics",
        priority: "medium",
        time: dayOfWeek === 1 ? "This Monday" : "This Week",
        icon: Sparkles,
        iconColor: "text-violet-400",
        iconBg: "bg-violet-500/10 border-violet-500/20"
      });
    }

    // 6. CONTEXTUAL TIPS
    const masteredPercent = revisions.length > 0
      ? Math.round((revisions.filter(r => r.status === "Mastered").length / revisions.length) * 100)
      : 0;

    if (solutions.length > 5 && revisions.length === 0) {
      notifs.push({
        id: "tip-add-revision",
        type: "tip",
        title: "💡 Tip: Set Up Your Revision Queue",
        body: `You have ${solutions.length} solutions but no revision queue! Go to Problems Catalog → edit any solution → set Revision Status to 'Need Revision' to activate SRS.`,
        href: "/revision",
        priority: "medium",
        time: "Tip",
        icon: Target,
        iconColor: "text-cyan-400",
        iconBg: "bg-cyan-500/10 border-cyan-500/20"
      });
    }

    if (masteredPercent < 30 && revisions.length > 3) {
      notifs.push({
        id: "tip-low-mastery",
        type: "tip",
        title: "💡 Tip: Boost Your Mastery Rate",
        body: `Only ${masteredPercent}% of your revisions are Mastered. Rate more problems as 'Easy' in your SRS queue to build long-term retention.`,
        href: "/revision",
        priority: "low",
        time: "Tip",
        icon: TrendingUp,
        iconColor: "text-emerald-400",
        iconBg: "bg-emerald-500/10 border-emerald-500/20"
      });
    }

    if (solutions.length === 0) {
      notifs.push({
        id: "welcome",
        type: "system",
        title: "👋 Welcome to LeetVault Pro!",
        body: "Start by adding your first solved problem. Go to Problems Catalog → Add Solution. The more you log, the smarter your AI recommendations get!",
        href: "/problems/new",
        priority: "medium",
        time: "Welcome",
        icon: BookOpen,
        iconColor: "text-indigo-400",
        iconBg: "bg-indigo-500/10 border-indigo-500/20"
      });
    }

    // Sort: high → medium → low
    const order = { high: 0, medium: 1, low: 2 };
    return notifs.sort((a, b) => order[a.priority] - order[b.priority]);
  }, [solutions, revisions, user, now]);

  const highCount = notifications.filter(n => n.priority === "high").length;

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Bell className="w-5 h-5 text-indigo-400" />
            Notification Center
          </h1>
          <p className="text-xs text-slate-400 mt-0.5 font-medium">
            {notifications.length} notification{notifications.length !== 1 ? "s" : ""} — {highCount > 0 ? `${highCount} require attention` : "All clear!"}
          </p>
        </div>

        {highCount > 0 && (
          <span className="px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5" />
            {highCount} Action Required
          </span>
        )}
      </div>

      {/* NOTIFICATIONS LIST */}
      {notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4">
            <CheckCircle2 className="w-7 h-7 text-emerald-400" />
          </div>
          <h3 className="text-base font-bold text-white">All Caught Up!</h3>
          <p className="text-xs text-slate-500 mt-1">No notifications right now. Keep solving!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notif, i) => {
            const Icon = notif.icon;
            const priorityBorder = notif.priority === "high" ? "border-l-rose-500" : notif.priority === "medium" ? "border-l-amber-500/50" : "border-l-white/10";

            const inner = (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className={`glass-premium rounded-xl p-4 border border-white/5 border-l-2 ${priorityBorder} flex items-start gap-4 relative overflow-hidden hover:border-white/10 transition-all group ${notif.href ? "cursor-pointer" : ""}`}
              >
                {/* Priority stripe */}
                {notif.priority === "high" && (
                  <div className="absolute top-0 left-0 w-full h-px bg-linear-to-r from-rose-500/30 via-rose-500/10 to-transparent" />
                )}

                {/* Icon */}
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${notif.iconBg}`}>
                  <Icon className={`w-5 h-5 ${notif.iconColor}`} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-100 group-hover:text-white transition-colors leading-snug">
                      {notif.title}
                    </h3>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Clock className="w-3 h-3 text-slate-600" />
                      <span className="text-[9px] text-slate-500 font-medium">{notif.time}</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{notif.body}</p>
                </div>

                {/* Arrow */}
                {notif.href && (
                  <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-slate-400 transition-colors shrink-0 mt-0.5" />
                )}
              </motion.div>
            );

            return notif.href ? (
              <Link key={notif.id} href={notif.href}>{inner}</Link>
            ) : (
              <div key={notif.id}>{inner}</div>
            );
          })}
        </div>
      )}

      {/* WEEKLY STATS CARD */}
      {solutions.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-premium rounded-xl p-5 border border-white/5 space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-white/5 pb-3">
            <Sparkles className="w-4 h-4 text-violet-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">This Week&apos;s Summary</h3>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {[
              {
                label: "Solved This Week",
                value: solutions.filter(s => (now - s.createdAt) / (1000 * 60 * 60 * 24) <= 7).length,
                color: "text-emerald-400"
              },
              {
                label: "Streak",
                value: `${user?.streak?.current || 0}d`,
                color: "text-orange-400"
              },
              {
                label: "Revisions Due",
                value: revisions.filter(r => r.dueDate <= now && r.status !== "Mastered").length,
                color: "text-rose-400"
              }
            ].map(stat => (
              <div key={stat.label} className="text-center">
                <p className={`text-2xl font-black ${stat.color}`}>{stat.value}</p>
                <p className="text-[9px] text-slate-500 font-semibold mt-0.5 uppercase tracking-wider">{stat.label}</p>
              </div>
            ))}
          </div>
          <Link href="/analytics">
            <button className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-violet-500/20 bg-violet-500/5 hover:bg-violet-500/10 text-violet-300 text-xs font-bold transition-all cursor-pointer">
              <TrendingUp className="w-3.5 h-3.5" />
              View Full Analytics
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </Link>
        </motion.div>
      )}
    </div>
  );
}
