"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { LayoutDashboard, Code2, CalendarRange, Building2, User } from "lucide-react";
import { useVaultStore } from "@/store/useVaultStore";

export function MobileBottomNav() {
  const pathname = usePathname();
  const user = useVaultStore((state) => state.user);
  const portfolioHref = user ? `/portfolio/${user.username || user.id}` : "/dashboard";

  const tabs = [
    { label: "Home", href: "/dashboard", icon: LayoutDashboard },
    { label: "Problems", href: "/problems", icon: Code2 },
    { label: "Revise", href: "/revision", icon: CalendarRange },
    { label: "Interviews", href: "/interviews", icon: Building2 },
    { label: "Portfolio", href: portfolioHref, icon: User },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 md:hidden border-t border-white/5 safe-area-pb"
      style={{ background: "rgba(8, 6, 18, 0.95)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)" }}
    >
      <div className="flex items-center justify-around px-2 pt-2 pb-safe">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = pathname === tab.href || pathname.startsWith(tab.href + "/");

          return (
            <Link key={tab.label} href={tab.href} className="flex-1 flex flex-col items-center gap-1 py-1.5 relative">
              <div className="relative">
                <Icon className={`w-5 h-5 transition-colors ${isActive ? "text-indigo-400" : "text-slate-500"}`} />
                {isActive && (
                  <motion.div
                    layoutId="mobile-nav-dot"
                    className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-indigo-500"
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                )}
              </div>
              <span className={`text-[10px] font-semibold transition-colors ${isActive ? "text-indigo-400" : "text-slate-600"}`}>
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
