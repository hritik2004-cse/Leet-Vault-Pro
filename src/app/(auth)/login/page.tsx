"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as zod from "zod";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useVaultStore } from "@/store/useVaultStore";
import { auth, isFirebaseConfigured } from "@/lib/firebase";
import { signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, GithubAuthProvider } from "firebase/auth";
import { Terminal, Lock, Mail, ShieldCheck } from "lucide-react";
import { FaGithub, FaGoogle } from "react-icons/fa6";

// Form Validation Schema
const loginSchema = zod.object({
  email: zod.string().email("Please enter a valid email address"),
  password: zod.string().min(6, "Password must be at least 6 characters"),
  rememberMe: zod.boolean().optional(),
});

type LoginFormValues = zod.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  
  // Zustand actions
  const isAuthenticated = useVaultStore((state) => state.isAuthenticated);
  const loginMockUser = useVaultStore((state) => state.loginMockUser);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      router.push("/dashboard");
    }
  }, [isAuthenticated, router]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", rememberMe: false },
  });

  const onSubmit = async (data: LoginFormValues) => {
    setIsLoading(true);
    
    // Fallback if Firebase not configured
    if (!isFirebaseConfigured || !auth) {
      setTimeout(() => {
        loginMockUser();
        toast.success("Successfully logged into LeetVault Demo!");
        setIsLoading(false);
        router.push("/dashboard");
      }, 1000);
      return;
    }

    try {
      await signInWithEmailAndPassword(auth, data.email, data.password);
      toast.success("Successfully logged in!");
      router.push("/dashboard");
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Invalid email or password credentials.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOAuthLogin = async (providerName: "google" | "github") => {
    setIsLoading(true);
    
    if (!isFirebaseConfigured || !auth) {
      setTimeout(() => {
        loginMockUser(providerName === "google" ? "esheng5" : "esheng-git");
        toast.success(`Successfully logged in via ${providerName === "google" ? "Google" : "GitHub"} (Demo)!`);
        setIsLoading(false);
        router.push("/dashboard");
      }, 800);
      return;
    }

    try {
      const provider = providerName === "google" ? new GoogleAuthProvider() : new GithubAuthProvider();
      await signInWithPopup(auth, provider);
      toast.success(`Successfully authenticated via ${providerName.toUpperCase()}!`);
      router.push("/dashboard");
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || `Authentication via ${providerName} failed.`);
    } finally {
      setIsLoading(false);
    }
  };

  const triggerInstantDemo = () => {
    setIsLoading(true);
    setTimeout(() => {
      loginMockUser();
      toast.success("Welcome back! Instant demo active.");
      setIsLoading(false);
      router.push("/dashboard");
    }, 500);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center relative bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))] from-indigo-950 via-slate-950 to-black p-4">
      {/* Background Neon Blurs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse-slow pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl animate-pulse-slow pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        {/* Brand Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-linear-to-tr from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 mb-3 border border-white/10">
            <Terminal className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white bg-clip-text">
            Leet<span className="text-transparent bg-clip-text bg-linear-to-r from-violet-400 to-indigo-400">Vault</span> Pro
          </h1>
          <p className="text-sm text-slate-400 mt-1">SaaS LeetCode Knowledge Base</p>
        </div>

        {/* Card Body */}
        <div className="glass-premium rounded-2xl p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-linear-to-r from-violet-500 via-indigo-500 to-emerald-500" />
          
          <div className="flex items-center gap-2 mb-6">
            <ShieldCheck className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-semibold text-slate-200">Secure Sign In</h2>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Email Field */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5 uppercase tracking-wider">Email Address <span className="text-rose-500 ml-0.5">*</span></label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                <input
                  {...register("email")}
                  type="email"
                  placeholder="name@company.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm text-white glass-input outline-none"
                />
              </div>
              {errors.email && (
                <p className="text-xs text-rose-500 mt-1 font-medium">{errors.email.message}</p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-300 uppercase tracking-wider">Password <span className="text-rose-500 ml-0.5">*</span></label>
                <Link href="/forgot-password" className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors font-medium">
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                <input
                  {...register("password")}
                  type="password"
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm text-white glass-input outline-none"
                />
              </div>
              {errors.password && (
                <p className="text-xs text-rose-500 mt-1 font-medium">{errors.password.message}</p>
              )}
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  {...register("rememberMe")}
                  type="checkbox"
                  className="rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
                />
                Remember me
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 rounded-lg text-sm font-semibold text-white bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 transition-all duration-200 shadow-md shadow-indigo-500/20 active:scale-[0.98] disabled:opacity-50 disabled:scale-100 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-6 flex items-center justify-center">
            <div className="absolute inset-0 w-full border-t border-white/5" />
            <span className="relative px-3 bg-[#0a0a10] text-[10px] uppercase font-bold tracking-widest text-slate-500">
              Or Connect With
            </span>
          </div>

          {/* Social Logins */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              onClick={() => handleOAuthLogin("google")}
              disabled={isLoading}
              className="flex items-center justify-center gap-2 py-2 border border-white/5 rounded-lg text-xs font-semibold text-slate-200 hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <FaGoogle className="w-4 h-4 text-rose-400" />
              Google
            </button>
            <button
              onClick={() => handleOAuthLogin("github")}
              disabled={isLoading}
              className="flex items-center justify-center gap-2 py-2 border border-white/5 rounded-lg text-xs font-semibold text-slate-200 hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <FaGithub className="w-4 h-4 text-slate-300" />
              GitHub
            </button>
          </div>

          {/* Recruiter Cheat Mode (Instant Test Drive) */}
          <button
            onClick={triggerInstantDemo}
            disabled={isLoading}
            className="w-full py-2 border border-emerald-500/20 rounded-lg text-xs font-semibold text-emerald-400 bg-emerald-500/5 hover:bg-emerald-500/10 hover:border-emerald-500/40 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" />
            Recruiter Instant Demo Test-Drive
          </button>
        </div>

        {/* Footer Link */}
        <p className="text-center text-xs text-slate-400 mt-6">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="text-indigo-400 hover:text-indigo-300 transition-colors font-semibold">
            Create Account
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
