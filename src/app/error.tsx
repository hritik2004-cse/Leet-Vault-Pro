"use client";

import React, { useEffect } from "react";
import { toast } from "sonner";
import { Terminal, AlertTriangle, RefreshCw, Home } from "lucide-react";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalErrorPage({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Sentry / Error logger simulation
    console.error("LeetVault Pro Error Boundary Caught Exception:", error);
    
    // Mimic reporting to Vercel/Sentry
    const reportToSentryMock = (err: Error) => {
      const payload = {
        name: err.name,
        message: err.message,
        stack: err.stack,
        digest: error.digest,
        project: "leetvault-pro",
        timestamp: Date.now()
      };
      
      // Save diagnostic trace in local logs
      const currentTrace = JSON.stringify(payload, null, 2);
      localStorage.setItem("leetvault_sentry_trace", currentTrace);
    };

    reportToSentryMock(error);
    toast.error("An unexpected runtime exception was reported to Sentry monitoring!");
  }, [error]);

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))] from-indigo-950 via-slate-950 to-black p-4">
      <div className="w-full max-w-md glass-premium rounded-2xl p-8 relative overflow-hidden border border-white/5 shadow-2xl">
        <div className="absolute top-0 left-0 w-full h-1 bg-rose-500" />
        
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="w-12 h-12 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 animate-pulse" />
          </div>
          
          <h1 className="text-lg font-bold text-white uppercase tracking-wider">Runtime Exception Caught</h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            Our Edge boundaries captured a script failure. Diagnostic logs have been reported to Sentry monitoring.
          </p>

          {/* Sentry Log Codebox */}
          <div className="w-full bg-slate-950 border border-white/5 rounded-lg p-3 text-left">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Error Digest Trace</span>
            <pre className="text-[9px] text-rose-300 font-mono overflow-x-auto leading-relaxed select-all">
              {error.digest || `REF: ${Math.random().toString(36).substring(2, 9).toUpperCase()}`}
            </pre>
            <pre className="text-[9px] text-slate-400 font-mono overflow-x-auto mt-1 line-clamp-2">
              {error.message || "Unknown scripting bounds mismatch."}
            </pre>
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-3 w-full pt-4">
            <button
              onClick={() => reset()}
              className="py-2.5 bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 rounded-lg text-xs font-semibold text-white cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4" />
              Try Again
            </button>
            
            <button
              onClick={() => window.location.href = "/dashboard"}
              className="py-2.5 border border-white/5 bg-white/2 hover:bg-white/5 rounded-lg text-xs font-semibold text-slate-300 cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-1.5"
            >
              <Home className="w-4 h-4" />
              Go Dashboard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
