"use client";

import React, { useMemo } from "react";
import { useVaultStore } from "@/store/useVaultStore";
import { 
  Radar, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  ResponsiveContainer,
  PieChart, 
  Pie, 
  Cell,
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip as RechartsTooltip,
  LineChart,
  Line
} from "recharts";
import { 
  PieChart as PieIcon, 
  TrendingUp, 
  Target, 
  Briefcase, 
  Code2, 
  Compass, 
  Award,
  BookOpen
} from "lucide-react";

export default function AnalyticsPage() {
  const solutions = useVaultStore((state) => state.solutions);
  const revisions = useVaultStore((state) => state.revisions);

  const totalSolved = solutions.length;
  const easySolved = solutions.filter(s => s.difficulty === "Easy").length;
  const mediumSolved = solutions.filter(s => s.difficulty === "Medium").length;
  const hardSolved = solutions.filter(s => s.difficulty === "Hard").length;

  // 1. Language Distribution data
  const languageData = useMemo(() => {
    const counts: Record<string, number> = {};
    solutions.forEach(s => {
      counts[s.programmingLanguage] = (counts[s.programmingLanguage] || 0) + 1;
    });
    
    const colors = ["#818cf8", "#34d399", "#fb7185", "#fbbf24", "#38bdf8", "#a78bfa", "#f472b6"];
    return Object.entries(counts).map(([name, value], idx) => ({
      name,
      value,
      color: colors[idx % colors.length]
    }));
  }, [solutions]);

  // 2. Topic Tags Distribution (Radar Chart)
  const topicData = useMemo(() => {
    const counts: Record<string, number> = {};
    solutions.forEach(s => {
      s.topicTags.forEach(tag => {
        counts[tag] = (counts[tag] || 0) + 1;
      });
    });

    return Object.entries(counts)
      .map(([subject, count]) => ({
        subject,
        A: count,
        fullMark: Math.max(...Object.values(counts)) + 1
      }))
      .slice(0, 6); // show top 6 for a clean radar grid
  }, [solutions]);

  // 3. Company-Wise problemsSolved (Bar Chart)
  const companyData = useMemo(() => {
    const counts: Record<string, number> = {};
    solutions.forEach(s => {
      s.companyTags.forEach(comp => {
        counts[comp] = (counts[comp] || 0) + 1;
      });
    });

    const presetCompanies = ["Google", "Amazon", "Microsoft", "Meta", "Netflix", "Apple"];
    return presetCompanies.map(name => ({
      name,
      solved: counts[name] || 0
    }));
  }, [solutions]);

  // 4. Revision progress rate — real weekly mastery counts from actual review history
  const revisionProgressData = useMemo(() => {
    // Build last 5 week buckets
    const weeks = Array.from({ length: 5 }, (_, i) => {
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - (4 - i) * 7 - 6);
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date();
      weekEnd.setDate(weekEnd.getDate() - (4 - i) * 7 + 1);
      weekEnd.setHours(23, 59, 59, 999);
      return {
        label: i === 4 ? "Active" : `Wk ${i + 1}`,
        start: weekStart.getTime(),
        end: weekEnd.getTime()
      };
    });

    // Count mastered/revised reviews that happened within each week window
    return weeks.map(wk => {
      let count = 0;
      revisions.forEach(r => {
        r.history.forEach(h => {
          if (
            h.reviewedAt >= wk.start &&
            h.reviewedAt <= wk.end &&
            (h.rating === "easy" || h.rating === "good")
          ) {
            count++;
          }
        });
      });

      // If active week, also count current Mastered revisions not in history
      if (wk.label === "Active") {
        const masteredNow = revisions.filter(r => r.status === "Mastered").length;
        count = Math.max(count, masteredNow);
      }

      return { week: wk.label, mastered: count };
    });
  }, [revisions]);

  // Strongest and weakest topic decider
  const topicStrengths = useMemo(() => {
    const topicScore: Record<string, { solved: number; mastered: number }> = {};
    solutions.forEach(s => {
      s.topicTags.forEach(tag => {
        if (!topicScore[tag]) topicScore[tag] = { solved: 0, mastered: 0 };
        topicScore[tag].solved += 1;
        if (s.revisionStatus === "Mastered" || s.revisionStatus === "Revised") {
          topicScore[tag].mastered += 1;
        }
      });
    });

    const stats = Object.entries(topicScore).map(([tag, score]) => ({
      tag,
      ratio: score.mastered / score.solved,
      solved: score.solved
    }));

    const sorted = [...stats].sort((a, b) => b.ratio - a.ratio);
    
    return {
      strongest: sorted[0]?.tag || "Arrays",
      weakest: sorted[sorted.length - 1]?.tag || "Dynamic Programming"
    };
  }, [solutions]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
          Deep Learning Analytics
        </h1>
        <p className="text-xs text-slate-400 mt-0.5 font-medium">Diagnose technical weak spots, trace review trends, and review FAANG prep weightage.</p>
      </div>

      {/* METRICS GRID SUMMARY */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 select-none">
        {/* Strongest topic */}
        <div className="glass-premium rounded-xl p-5 border border-white/5 flex items-center gap-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-xl pointer-events-none" />
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
            <Award className="w-6 h-6 animate-bounce" />
          </div>
          <div className="space-y-1 overflow-hidden">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Strongest Topic</span>
            <h3 className="text-sm font-bold text-white truncate">{topicStrengths.strongest}</h3>
            <p className="text-[9px] text-slate-500 font-medium">High mastery retention rate</p>
          </div>
        </div>

        {/* Focus topic */}
        <div className="glass-premium rounded-xl p-5 border border-white/5 flex items-center gap-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/5 rounded-full blur-xl pointer-events-none" />
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl">
            <Target className="w-6 h-6 animate-pulse" />
          </div>
          <div className="space-y-1 overflow-hidden">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Weakest Topic</span>
            <h3 className="text-sm font-bold text-white truncate">{topicStrengths.weakest}</h3>
            <p className="text-[9px] text-rose-400 font-semibold uppercase tracking-wider">Focus Target</p>
          </div>
        </div>

        {/* Average difficulty indicator */}
        <div className="glass-premium rounded-xl p-5 border border-white/5 flex items-center gap-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-xl pointer-events-none" />
          <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
            <Compass className="w-6 h-6" />
          </div>
          <div className="space-y-1 overflow-hidden">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Average Difficulty</span>
            <h3 className="text-sm font-bold text-white">
              {mediumSolved >= easySolved && mediumSolved >= hardSolved ? "MEDIUM" : easySolved >= hardSolved ? "EASY" : "HARD"}
            </h3>
            <p className="text-[9px] text-slate-500 font-medium">Corresponds to standard rounds</p>
          </div>
        </div>
      </div>

      {/* CHARTS GRID PLATFORM */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Chart 1: Topic Coverage (Radar) */}
        <div className="glass-premium rounded-xl p-5 border border-white/5 space-y-4">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-white/5 pb-2">Topic Tags Coverage (Radar)</p>
          {topicData.length > 0 ? (
            <div className="w-full h-64 flex justify-center">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={topicData}>
                  <PolarGrid stroke="rgba(255,255,255,0.05)" />
                  <PolarAngleAxis dataKey="subject" stroke="#94a3b8" fontSize={9} />
                  <PolarRadiusAxis stroke="#475569" fontSize={8} />
                  <Radar name="Topic Count" dataKey="A" stroke="#818cf8" fill="#818cf8" fillOpacity={0.2} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-slate-500 text-xs italic select-none">
              No topic tag data compiled. Create solutions to view Radar tags!
            </div>
          )}
        </div>

        {/* Chart 2: Language usage share (Pie) */}
        <div className="glass-premium rounded-xl p-5 border border-white/5 space-y-4">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-white/5 pb-2">Programming Language Share</p>
          {languageData.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
              <div className="w-full h-48 flex justify-center relative">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <PieChart>
                    <Pie
                      data={languageData}
                      cx="50%"
                      cy="50%"
                      innerRadius={36}
                      outerRadius={54}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {languageData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip 
                      contentStyle={{ background: "#0f0f19", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "6px" }}
                      itemStyle={{ color: "#f8fafc", fontSize: "10px" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute top-[40%] flex flex-col items-center select-none">
                  <span className="text-lg font-bold text-white">{totalSolved}</span>
                  <span className="text-[8px] uppercase tracking-widest text-slate-500 font-bold">Solutions</span>
                </div>
              </div>

              {/* Legends list */}
              <div className="space-y-1.5 custom-scrollbar max-h-[160px] overflow-y-auto pr-1">
                {languageData.map((entry) => (
                  <div key={entry.name} className="flex items-center justify-between text-xs font-semibold select-none">
                    <span className="flex items-center gap-2 text-slate-300">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                      {entry.name}
                    </span>
                    <span className="text-slate-500">{entry.value} solves</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-slate-500 text-xs italic select-none">
              No language data registered yet.
            </div>
          )}
        </div>

        {/* Chart 3: Company preparation target (Bar) */}
        <div className="glass-premium rounded-xl p-5 border border-white/5 space-y-4">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-white/5 pb-2">Company Target Coverage</p>
          <div className="w-full h-60">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={companyData}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} allowDecimals={false} />
                <RechartsTooltip 
                  contentStyle={{ background: "#0f0f19", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "6px" }}
                  itemStyle={{ color: "#f8fafc", fontSize: "10px" }}
                />
                <Bar dataKey="solved" fill="#818cf8" radius={[4, 4, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: SRS Spaced Repetition Mastery trend (Line) */}
        <div className="glass-premium rounded-xl p-5 border border-white/5 space-y-4">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-white/5 pb-2">SRS Spaced Repetition Mastery Trend</p>
          <div className="w-full h-60">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <LineChart data={revisionProgressData}>
                <XAxis dataKey="week" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} allowDecimals={false} />
                <RechartsTooltip 
                  contentStyle={{ background: "#0f0f19", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "6px" }}
                  itemStyle={{ color: "#f8fafc", fontSize: "10px" }}
                />
                <Line type="monotone" dataKey="mastered" stroke="#34d399" strokeWidth={2.5} dot={{ fill: "#34d399", strokeWidth: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
}
