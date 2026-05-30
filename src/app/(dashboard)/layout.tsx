"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useVaultStore } from "@/store/useVaultStore";
import { syncLeetCodeProfileStatsAction } from "@/actions/leetcode-actions";
import { CommandPalette } from "@/components/CommandPalette";
import { FloatingActionMenu } from "@/components/FloatingActionMenu";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { 
  LayoutDashboard, 
  Code2, 
  CalendarRange, 
  FolderGit2, 
  PieChart, 
  Settings, 
  LogOut, 
  Command, 
  RefreshCw, 
  Menu, 
  X, 
  User, 
  ChevronRight,
  Building2,
  TrendingUp,
  Terminal,
  Activity,
  Globe,
  Database,
  Calendar,
  ExternalLink,
  Network,
  Bell
} from "lucide-react";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSyncingStats, setIsSyncingStats] = useState(false);

  // Profile & Settings Modal local states
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tempLeetCodeUsername, setTempLeetCodeUsername] = useState("");
  const [tempDisplayName, setTempDisplayName] = useState("");

  // Zustand states
  const user = useVaultStore((state) => state.user);
  const isAuthenticated = useVaultStore((state) => state.isAuthenticated);
  const isFirebaseMode = useVaultStore((state) => state.isFirebaseMode);
  const logout = useVaultStore((state) => state.logout);
  const updateLeetCodeUsername = useVaultStore((state) => state.updateLeetCodeUsername);
  const setCommandPaletteOpen = useVaultStore((state) => state.setCommandPaletteOpen);

  // Sync settings inputs when user data is available
  useEffect(() => {
    if (user) {
      setTempLeetCodeUsername(user.leetcodeUsername || "");
      setTempDisplayName(user.displayName || "");
    }
  }, [user, settingsOpen]);

  // Client-side authentication guard
  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, router]);

  // Daily streak auto-increment for local (non-Firebase) users
  // Firebase users get their streak updated in AuthProvider on onAuthStateChanged
  useEffect(() => {
    if (!user || isFirebaseMode) return;

    const todayStr = new Date().toISOString().split("T")[0];
    const lastActive = user.streak?.lastActiveDate || "";

    if (lastActive === todayStr) return; // Already updated today

    let currentStreak = user.streak?.current || 0;
    let longestStreak = user.streak?.longest || 0;

    if (lastActive) {
      const diffMs = new Date(todayStr).getTime() - new Date(lastActive).getTime();
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        // Consecutive day — increment
        currentStreak += 1;
        longestStreak = Math.max(longestStreak, currentStreak);
      } else if (diffDays > 1) {
        // Streak broken
        currentStreak = 1;
      }
    } else {
      // First ever login
      currentStreak = 1;
      longestStreak = Math.max(1, longestStreak);
    }

    useVaultStore.setState(state => {
      if (!state.user) return state;
      return {
        user: {
          ...state.user,
          streak: {
            current: currentStreak,
            longest: longestStreak,
            lastActiveDate: todayStr
          },
          updatedAt: Date.now()
        }
      };
    });

    if (currentStreak > 1) {
      toast.success(`🔥 Day ${currentStreak} streak! Keep going!`, { duration: 4000 });
    }
  }, [user?.id, isFirebaseMode]); // Only re-run when user id changes (login events)

  // Command palette listener (Ctrl + K / Cmd + K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setCommandPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [setCommandPaletteOpen]);

  const handleLogout = () => {
    logout();
    toast.success("Successfully logged out.");
    router.push("/login");
  };

  const handleLeetCodeSync = async () => {
    if (!user?.leetcodeUsername) {
      toast.error("Please set your LeetCode Username in Settings first!");
      setSettingsOpen(true);
      return;
    }

    setIsSyncingStats(true);
    toast.loading("Syncing LeetCode profile...", { id: "lc-sync" });

    try {
      const res = await syncLeetCodeProfileStatsAction(user.leetcodeUsername);
      if (res.success && res.data) {
        // Sync stats inside Zustand profile
        useVaultStore.setState((state) => {
          if (!state.user) return state;
          return {
            user: {
              ...state.user,
              streak: {
                current: res.data!.streak || state.user.streak.current,
                longest: Math.max(state.user.streak.longest, res.data!.streak),
                lastActiveDate: new Date().toISOString().split("T")[0]
              }
            }
          };
        });

        toast.success(`Synced statistics for ${user.leetcodeUsername}! Total Solved: ${res.data.totalSolved}`, { id: "lc-sync" });
      } else {
        toast.error(res.error || "Failed to synchronize profile stats.", { id: "lc-sync" });
      }
    } catch (err) {
      toast.error("Failed to sync due to network issue.", { id: "lc-sync" });
    } finally {
      setIsSyncingStats(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempDisplayName.trim()) {
      toast.error("Display name is required!");
      return;
    }

    // Update locally in Zustand store
    useVaultStore.setState((state) => {
      if (!state.user) return state;
      return {
        user: {
          ...state.user,
          displayName: tempDisplayName.trim(),
          leetcodeUsername: tempLeetCodeUsername.trim(),
          updatedAt: Date.now()
        }
      };
    });

    // Save in Firestore if live
    if (isFirebaseMode && user) {
      try {
        const { db } = await import("@/lib/firebase");
        const { doc, updateDoc } = await import("firebase/firestore");
        if (db) {
          const userDocRef = doc(db, "users", user.id);
          await updateDoc(userDocRef, {
            displayName: tempDisplayName.trim(),
            leetcodeUsername: tempLeetCodeUsername.trim(),
            updatedAt: Date.now()
          });
        }
      } catch (err) {
        console.error("Firestore settings save failed:", err);
      }
    }

    toast.success("Profile and settings updated successfully!");
    setSettingsOpen(false);
  };

  // Nav Items
  // Compute live notification badge count from store
  const solutions = useVaultStore(s => s.solutions);
  const revisions = useVaultStore(s => s.revisions);
  const nowTs = Date.now();
  const notificationCount = useMemo(() => {
    const overdueCount = revisions.filter(r => r.dueDate <= nowTs && r.status !== "Mastered").length;
    const streak = user?.streak?.current || 0;
    const milestones = [3, 7, 14, 21, 30, 60, 100, 365];
    const streakMilestone = milestones.includes(streak) ? 1 : 0;
    return overdueCount + streakMilestone;
  }, [revisions, user, nowTs]);

  const navItems = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, badge: 0 },
    { name: "Problems Catalog", href: "/problems", icon: Code2, badge: 0 },
    { name: "Learning Graph", href: "/learning-map", icon: Network, badge: 0 },
    { name: "SRS Revision", href: "/revision", icon: CalendarRange, badge: revisions.filter(r => r.dueDate <= nowTs && r.status !== "Mastered").length },
    { name: "Curated Tracks", href: "/collections", icon: FolderGit2, badge: 0 },
    { name: "Interview Log", href: "/interviews", icon: Building2, badge: 0 },
    { name: "Deep Analytics", href: "/analytics", icon: PieChart, badge: 0 },
    { name: "Notifications", href: "/notifications", icon: Bell, badge: notificationCount },
  ];

  // Helper for Breadcrumbs
  const getBreadcrumbs = () => {
    const parts = pathname.split("/").filter(p => p);
    return parts.map((part, idx) => {
      const name = part.charAt(0).toUpperCase() + part.slice(1);
      const href = "/" + parts.slice(0, idx + 1).join("/");
      return { name: name.replace("-", " "), href };
    });
  };

  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-slate-950">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-screen flex bg-slate-950 text-slate-100 overflow-hidden">
      {/* GLOBAL COMMAND PALETTE */}
      <CommandPalette />

      {/* DESKTOP SIDEBAR — fixed height, never scrolls */}
      <aside className="hidden md:flex flex-col w-64 h-screen glass border-r border-white/5 p-4 shrink-0 z-20 sticky top-0">
        <div className="absolute top-0 left-0 w-full h-px bg-linear-to-r from-transparent via-violet-500/20 to-transparent" />
        
        {/* Brand Header — fixed top of sidebar */}
        <div className="flex items-center gap-3 px-2 py-4 mb-4 shrink-0">
          <div className="w-9 h-9 rounded-lg bg-linear-to-tr from-violet-600 to-indigo-600 flex items-center justify-center border border-white/10 shadow-lg shadow-indigo-500/20">
            <Terminal className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold tracking-tight text-white text-lg">
            Leet<span className="text-indigo-400">Vault</span> Pro
          </span>
        </div>

        {/* Navigation links — scrollable if needed, no scrollbar */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto scrollbar-none py-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;

            return (
              <Link key={item.name} href={item.href} className="block group">
                <div className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all relative overflow-hidden ${
                  isActive 
                    ? "text-white bg-indigo-500/10 border-l-2 border-indigo-500" 
                    : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                }`}>
                  <Icon className={`w-4 h-4 transition-transform group-hover:scale-110 ${isActive ? "text-indigo-400" : "text-slate-500"}`} />
                  <span className="flex-1">{item.name}</span>
                  {item.badge > 0 && (
                    <span className="min-w-[18px] h-[18px] rounded-full bg-rose-500 text-[9px] font-black text-white flex items-center justify-center px-1">
                      {item.badge > 9 ? "9+" : item.badge}
                    </span>
                  )}
                  {isActive && (
                    <motion.div
                      layoutId="active-nav-glow"
                      className="absolute right-0 top-0 h-full w-2 bg-indigo-500/30 blur-sm"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* User Card & Settings/Logout — pinned to bottom */}
        <div className="pt-3 border-t border-white/5 space-y-1 shrink-0">
          <div className="flex items-center gap-3 px-2 py-1">
            {user.photoURL ? (
              <img 
                src={user.photoURL} 
                alt={user.displayName} 
                className="w-8 h-8 rounded-full object-cover border border-white/10 shrink-0" 
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-linear-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-xs font-bold text-white border border-white/10 shrink-0">
                {user.displayName.charAt(0)}
              </div>
            )}
            <div className="flex-1 overflow-hidden">
              <p className="text-xs font-semibold text-slate-200 truncate">{user.displayName}</p>
              <p className="text-[10px] text-slate-500 truncate">{user.email}</p>
            </div>
          </div>

          <button
            onClick={() => setSettingsOpen(true)}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-slate-100 hover:bg-white/5 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4 text-slate-400" />
            Profile & Settings
          </button>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/5 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Logout Session
          </button>
        </div>
      </aside>

      {/* MOBILE HEADER & DRAWER */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.aside 
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              className="w-64 h-full bg-[#07070d] border-r border-white/5 p-4 flex flex-col z-50"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-indigo-400" />
                  <span className="font-bold text-white">LeetVault Pro</span>
                </div>
                <button onClick={() => setMobileMenuOpen(false)}>
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <nav className="flex-1 space-y-1.5">
                {navItems.map((item) => {
                  const isActive = pathname === item.href;
                  const Icon = item.icon;

                  return (
                    <Link key={item.name} href={item.href} onClick={() => setMobileMenuOpen(false)}>
                      <div className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold ${
                        isActive ? "text-white bg-indigo-500/10" : "text-slate-400"
                      }`}>
                        <Icon className="w-4 h-4" />
                        {item.name}
                      </div>
                    </Link>
                  );
                })}
              </nav>

              <div className="pt-4 border-t border-white/5 space-y-2.5">
                <div className="flex items-center gap-3 px-1 py-1">
                  {user.photoURL ? (
                    <img 
                      src={user.photoURL} 
                      alt={user.displayName} 
                      className="w-8 h-8 rounded-full object-cover border border-white/10 shrink-0" 
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-linear-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-xs font-bold text-white border border-white/10 shrink-0">
                      {user.displayName.charAt(0)}
                    </div>
                  )}
                  <div className="flex-1 overflow-hidden">
                    <p className="text-xs font-semibold text-slate-300 truncate">{user.displayName}</p>
                    <p className="text-[9px] text-slate-500 truncate">{user.email}</p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setSettingsOpen(true);
                  }}
                  className="w-full flex items-center gap-3 py-1 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-slate-400" />
                  Profile & Settings
                </button>

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 py-1 text-xs font-semibold text-rose-400"
                >
                  <LogOut className="w-4 h-4" />
                  Logout Session
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MASTER MAIN WRAPPER — only this column scrolls */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* TOP NAVIGATION NAVBAR */}
        <header className="shrink-0 z-10 glass border-b border-white/5 py-3 px-4 md:px-6 flex items-center justify-between">
          {/* Left: Breadcrumbs & Toggle */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-1 rounded hover:bg-white/5"
            >
              <Menu className="w-5 h-5 text-slate-300" />
            </button>

            {/* Breadcrumb path */}
            <div className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-slate-400">
              <Link href="/dashboard" className="hover:text-slate-200">LeetVault</Link>
              <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
              {getBreadcrumbs().map((b, idx, arr) => (
                <React.Fragment key={b.name}>
                  <Link href={b.href} className={idx === arr.length - 1 ? "text-slate-200 font-semibold truncate" : "hover:text-slate-200"}>
                    {b.name}
                  </Link>
                  {idx < arr.length - 1 && <ChevronRight className="w-3.5 h-3.5 text-slate-600" />}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Right: Actions + User */}
          <div className="flex items-center gap-2">
            {/* Command Palette — xl screens only */}
            <button
              onClick={() => setCommandPaletteOpen(true)}
              className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/5 bg-white/2 cursor-pointer hover:bg-white/5 text-slate-400 hover:text-slate-300 transition-colors text-xs font-semibold"
            >
              <Command className="w-3.5 h-3.5" />
              <span className="hidden 2xl:inline">Quick Search...</span>
              <kbd className="text-[10px] bg-slate-900 border border-slate-700 px-1.5 py-0.5 rounded font-mono font-bold">
                ⌘K
              </kbd>
            </button>

            {/* LeetCode Sync — hidden on mobile */}
            <button
              onClick={handleLeetCodeSync}
              disabled={isSyncingStats}
              title="Sync LeetCode Stats"
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 border border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/10 hover:border-amber-500/40 text-amber-400 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                isSyncingStats ? "opacity-60 cursor-not-allowed" : ""
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingStats ? "animate-spin" : ""}`} />
              <span className="hidden md:inline">Sync</span>
            </button>

            {/* LeetCode link — hidden on mobile */}
            <a
              href="https://leetcode.com/"
              target="_blank"
              rel="noreferrer"
              title="Open LeetCode"
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 border border-indigo-500/20 bg-indigo-500/5 hover:bg-indigo-500/10 hover:border-indigo-500/40 text-indigo-400 text-xs font-semibold rounded-lg transition-all cursor-pointer select-none"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">LeetCode</span>
            </a>

            {/* Notification Bell */}
            <Link href="/notifications">
              <button className="relative p-2 rounded-lg hover:bg-white/5 text-slate-400 hover:text-slate-200 transition-colors">
                <Bell className="w-4 h-4" />
                {notificationCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-500 text-[9px] font-black text-white flex items-center justify-center">
                    {notificationCount > 9 ? "9+" : notificationCount}
                  </span>
                )}
              </button>
            </Link>

            {/* User Profile */}
            <div className="flex items-center gap-2.5 pl-3 border-l border-white/5 select-none" onClick={() => setSettingsOpen(true)}>
              <span className="hidden sm:inline-block text-xs font-bold text-slate-300 max-w-[120px] truncate cursor-pointer hover:text-slate-100 transition-colors">
                {user.displayName}
              </span>
              {user.photoURL ? (
                <img 
                  src={user.photoURL} 
                  alt={user.displayName} 
                  className="w-8 h-8 rounded-full object-cover border border-indigo-500/50 cursor-pointer" 
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-indigo-600/30 border border-indigo-500/50 flex items-center justify-center text-xs font-bold text-indigo-200 cursor-pointer">
                  {user.displayName.charAt(0)}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* PAGE CONTENT WRAPPER — scrollable zone */}
        <main className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="p-4 md:p-6 lg:p-8 max-w-screen-2xl mx-auto">
            {children}
          </div>
        </main>
      </div>

      {/* GLOBAL FLOATING ACTION MENU + MOBILE BOTTOM NAV */}
      <FloatingActionMenu />
      <MobileBottomNav />

      {/* ACCOUNT SETTINGS & PROFILE MODAL */}
      <AnimatePresence>
        {settingsOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4"
            onClick={() => setSettingsOpen(false)}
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
              
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-white/5 pb-3.5 mb-5">
                <div className="flex items-center gap-2">
                  <Settings className="w-5 h-5 text-indigo-400" />
                  <h2 className="text-sm font-bold uppercase tracking-widest text-slate-200">Profile & Platform Settings</h2>
                </div>
                <button 
                  onClick={() => setSettingsOpen(false)}
                  className="p-1 rounded hover:bg-white/5 text-slate-500 hover:text-slate-300 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSaveSettings} className="space-y-4">
                
                {/* Profile Pic Header */}
                <div className="flex items-center gap-4 p-3 border border-white/5 bg-white/1 rounded-xl">
                  {user.photoURL ? (
                    <img 
                      src={user.photoURL} 
                      alt={user.displayName} 
                      className="w-12 h-12 rounded-full object-cover border border-indigo-500/30" 
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-linear-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-base font-bold text-white border border-white/10">
                      {user.displayName.charAt(0)}
                    </div>
                  )}
                  <div className="space-y-0.5">
                    <h3 className="text-xs font-bold text-white">{user.displayName}</h3>
                    <p className="text-[10px] text-slate-500">{user.email}</p>
                    {user.photoURL && (
                      <span className="text-[8px] uppercase tracking-wider font-bold bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-1.5 py-0.5 rounded">
                        Synced with Google Account
                      </span>
                    )}
                  </div>
                </div>

                {/* Display Name Input */}
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Full Display Name <span className="text-rose-500 font-bold">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={tempDisplayName}
                    onChange={(e) => setTempDisplayName(e.target.value)}
                    placeholder="LeetCode Developer"
                    className="w-full px-3 py-2 rounded-lg text-xs text-white glass-input outline-none"
                  />
                </div>

                {/* LeetCode Username Input */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      LeetCode Profile Username
                    </label>
                    {user.leetcodeUsername ? (
                      <span className="text-[9px] font-bold text-emerald-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Linked as {user.leetcodeUsername}
                      </span>
                    ) : (
                      <span className="text-[9px] font-bold text-slate-500 italic">Not Linked</span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={tempLeetCodeUsername}
                    onChange={(e) => setTempLeetCodeUsername(e.target.value)}
                    placeholder="Enter your LeetCode username (e.g. esheng5)"
                    className="w-full px-3 py-2 rounded-lg text-xs text-white glass-input outline-none"
                  />
                  <p className="text-[9px] text-slate-500 leading-relaxed mt-1">
                    Connecting your LeetCode username enables you to synchronize streak calendars, problem solves stats, and global rankings directly from public endpoints.
                  </p>
                </div>

                {/* Platform Metadata details list */}
                <div className="pt-4 border-t border-white/5 space-y-2">
                  <h4 className="text-[9px] font-bold uppercase tracking-widest text-slate-500 mb-2">Platform Connection Details</h4>
                  
                  {/* Database Engine */}
                  <div className="flex items-center justify-between text-xs font-semibold py-1">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Database className="w-3.5 h-3.5 text-indigo-400" />
                      Storage Engine
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 border rounded-full ${
                      isFirebaseMode 
                        ? "border-emerald-500/20 text-emerald-400 bg-emerald-500/5" 
                        : "border-amber-500/20 text-amber-400 bg-amber-500/5"
                    }`}>
                      {isFirebaseMode ? "Cloud Firebase Live" : "Local Sandbox Fallback"}
                    </span>
                  </div>

                  {/* Sync status check */}
                  <div className="flex items-center justify-between text-xs font-semibold py-1">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-indigo-400" />
                      LeetCode Synchronization
                    </span>
                    <span className="text-slate-200">
                      {user.leetcodeUsername ? "Enabled (Sync button in header)" : "Unlinked"}
                    </span>
                  </div>
                </div>

                {/* Modal Buttons */}
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/5 mt-5">
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-xs font-semibold text-white rounded-lg shadow-md shadow-indigo-500/10 cursor-pointer active:scale-95 transition-all"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
