"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as zod from "zod";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { auth, isFirebaseConfigured } from "@/lib/firebase";
import { sendPasswordResetEmail } from "firebase/auth";
import { Terminal, Mail, ArrowLeft, KeyRound } from "lucide-react";

// Form Validation Schema
const forgotPasswordSchema = zod.object({
  email: zod.string().email("Please enter a valid email address"),
});

type ForgotPasswordFormValues = zod.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (data: ForgotPasswordFormValues) => {
    setIsLoading(true);

    if (!isFirebaseConfigured || !auth) {
      setTimeout(() => {
        setIsSent(true);
        toast.success("Demo Password Reset Email simulated successfully!");
        setIsLoading(false);
      }, 1000);
      return;
    }

    try {
      await sendPasswordResetEmail(auth, data.email);
      setIsSent(true);
      toast.success("Password reset email sent! Please check your inbox.");
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Failed to send reset email. Ensure the email is registered.");
    } finally {
      setIsLoading(false);
    }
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
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Leet<span className="text-transparent bg-clip-text bg-linear-to-r from-violet-400 to-indigo-400">Vault</span> Pro
          </h1>
          <p className="text-sm text-slate-400 mt-1">SaaS LeetCode Knowledge Base</p>
        </div>

        {/* Card Body */}
        <div className="glass-premium rounded-2xl p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-linear-to-r from-violet-500 via-indigo-500 to-emerald-500" />
          
          <div className="flex items-center gap-2 mb-4">
            <KeyRound className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-semibold text-slate-200">Reset Password</h2>
          </div>

          {!isSent ? (
            <>
              <p className="text-xs text-slate-400 mb-6 leading-relaxed">
                Enter your email address below and we will send you a secure link to reset your account password.
              </p>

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

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 rounded-lg text-sm font-semibold text-white bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 transition-all duration-200 shadow-md shadow-indigo-500/20 active:scale-[0.98] disabled:opacity-50 disabled:scale-100 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    "Send Reset Link"
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="text-center py-4">
              <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <Mail className="w-6 h-6 text-emerald-400" />
              </div>
              <h3 className="text-base font-semibold text-white mb-2">Check your email</h3>
              <p className="text-xs text-slate-400 mb-6 leading-relaxed">
                If the email is registered on our servers, we have sent a password reset link. Please check your spam folder if you do not see it soon.
              </p>
              <button
                onClick={() => setIsSent(false)}
                className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors font-semibold"
              >
                Resend email link
              </button>
            </div>
          )}

          {/* Divider */}
          <div className="border-t border-white/5 my-6" />

          {/* Go Back */}
          <Link href="/login" className="flex items-center justify-center gap-2 text-xs text-slate-400 hover:text-slate-200 transition-colors font-semibold">
            <ArrowLeft className="w-4 h-4" />
            Back to Sign In
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
