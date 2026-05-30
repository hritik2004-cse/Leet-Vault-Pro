"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as zod from "zod";
import { toast } from "sonner";
import { useVaultStore } from "@/store/useVaultStore";
import { autoFetchLeetCodeProblemAction } from "@/actions/leetcode-actions";
import { addSolutionAction } from "@/actions/solution-actions";
import { 
  ArrowLeft, 
  Terminal, 
  Sparkles, 
  Save, 
  Clock, 
  ShieldCheck, 
  Info,
  Code2,
  FileText,
  AlertTriangle
} from "lucide-react";

// Dynamically import Monaco Editor to completely bypass Next.js SSR hydration mismatches
const MonacoEditor = dynamic(
  () => import("@/components/MonacoEditor").then((mod) => mod.MonacoEditor),
  { ssr: false }
);

// Zod Schema
const problemSchema = zod.object({
  leetcodeUrl: zod.string().url("Please enter a valid URL").regex(/leetcode\.com\/problems\//, "Must be a valid LeetCode problem link"),
  problemTitle: zod.string().min(2, "Title must be at least 2 characters"),
  problemNumber: zod.number().min(1, "Must be a valid problem number"),
  difficulty: zod.enum(["Easy", "Medium", "Hard"]),
  programmingLanguage: zod.string().min(1, "Select a language"),
  solutionCode: zod.string().min(10, "Solution code is too short"),
  timeComplexity: zod.string().min(2, "Enter time complexity e.g. O(N)"),
  spaceComplexity: zod.string().min(2, "Enter space complexity e.g. O(1)"),
  explanation: zod.string().optional(),
  notes: zod.string().optional(),
  mistakesMade: zod.string().optional(),
  topicTagsInput: zod.string().optional(),
  companyTagsInput: zod.string().optional(),
  firstVersionTitle: zod.string().min(2, "Version message is required"),
});

type ProblemFormValues = zod.infer<typeof problemSchema>;

export default function NewProblemPage() {
  const router = useRouter();
  const [isFetching, setIsFetching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<"code" | "explanation" | "mistakes">("code");

  // Zustand actions
  const user = useVaultStore((state) => state.user);
  const addSolutionLocal = useVaultStore((state) => state.addSolution);
  const solutions = useVaultStore((state) => state.solutions);
  const isFirebaseMode = useVaultStore((state) => state.isFirebaseMode);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ProblemFormValues>({
    resolver: zodResolver(problemSchema),
    defaultValues: {
      leetcodeUrl: "",
      problemTitle: "",
      problemNumber: 1,
      difficulty: "Medium",
      programmingLanguage: "TypeScript",
      solutionCode: "// Write your solution here...\n",
      timeComplexity: "O(N)",
      spaceComplexity: "O(1)",
      explanation: "",
      notes: "",
      mistakesMade: "",
      topicTagsInput: "",
      companyTagsInput: "",
      firstVersionTitle: "Brute Force / Initial approach",
    },
  });

  const leetcodeUrlValue = watch("leetcodeUrl");

  // LeetCode URL auto-fetch operation
  const handleAutoFetch = async () => {
    if (!leetcodeUrlValue || !leetcodeUrlValue.includes("leetcode.com/problems/")) {
      toast.error("Please enter a valid LeetCode problem URL first!");
      return;
    }

    setIsFetching(true);
    toast.loading("Analyzing LeetCode problem details...", { id: "fetch" });

    try {
      const res = await autoFetchLeetCodeProblemAction(leetcodeUrlValue);
      if (res.success && res.data) {
        const q = res.data;
        setValue("problemTitle", q.title);
        setValue("problemNumber", q.problemNumber);
        setValue("difficulty", q.difficulty);
        setValue("topicTagsInput", q.topicTags.join(", "));
        toast.success(`Success! Loaded metadata for: ${q.title}`, { id: "fetch" });
      } else {
        toast.error(res.error || "Failed to fetch details automatically.", { id: "fetch" });
      }
    } catch (err) {
      toast.error("Failed to sync due to network issue.", { id: "fetch" });
    } finally {
      setIsFetching(false);
    }
  };

  const onSubmit = async (data: ProblemFormValues) => {
    // Duplicate solution check
    const cleanUrl = (url: string) => url.toLowerCase().replace(/\/$/, "").trim();
    const isDuplicate = solutions.some(
      (sol) => 
        sol.problemNumber === data.problemNumber || 
        cleanUrl(sol.leetcodeUrl) === cleanUrl(data.leetcodeUrl)
    );

    if (isDuplicate) {
      toast.error(`Problem #${data.problemNumber} already exists in your vault!`, {
        description: "You cannot create duplicate entries. Please update the existing entry with a new version instead."
      });
      return;
    }

    setIsSubmitting(true);
    
    // Parse tag buffers
    const topicTags = data.topicTagsInput
      ? data.topicTagsInput.split(",").map(t => t.trim()).filter(Boolean)
      : [];
    const companyTags = data.companyTagsInput
      ? data.companyTagsInput.split(",").map(t => t.trim()).filter(Boolean)
      : [];

    const solutionId = "sol-" + Math.random().toString(36).substring(2, 9) + "-" + Date.now();

    const formattedPayload = {
      problemNumber: data.problemNumber,
      problemTitle: data.problemTitle,
      leetcodeUrl: data.leetcodeUrl,
      difficulty: data.difficulty,
      programmingLanguage: data.programmingLanguage,
      solutionCode: data.solutionCode,
      timeComplexity: data.timeComplexity,
      spaceComplexity: data.spaceComplexity,
      explanation: data.explanation || "",
      notes: data.notes || "",
      mistakesMade: data.mistakesMade || "",
      topicTags,
      companyTags,
      revisionStatus: "Need Revision" as const,
      favoriteStatus: false,
      archived: false,
      versions: []
    };

    // Firebase Auth integration
    if (isFirebaseMode && user) {
      try {
        const res = await addSolutionAction(user.id, formattedPayload, data.firstVersionTitle);
        if (res.success) {
          toast.success("Successfully registered new solution in Cloud Firestore!");
          
          // Also sync to local Zustand store to keep immediate view updated
          addSolutionLocal({
            ...formattedPayload,
            id: res.solutionId!,
            userId: user.id,
            createdAt: Date.now(),
            updatedAt: Date.now()
          }, {
            versionTitle: data.firstVersionTitle,
            code: data.solutionCode,
            timeComplexity: data.timeComplexity,
            spaceComplexity: data.spaceComplexity,
            explanation: data.explanation || "Initial version."
          });

          router.push("/problems");
        } else {
          toast.error(res.error || "Failed to save solution to Cloud database.");
        }
      } catch (err: any) {
        toast.error(err.message || "Failed to submit.");
      } finally {
        setIsSubmitting(false);
      }
    } else {
      // Local fallback mode
      setTimeout(() => {
        addSolutionLocal({
          ...formattedPayload,
          id: solutionId,
          userId: "mock-user",
          createdAt: Date.now(),
          updatedAt: Date.now()
        }, {
          versionTitle: data.firstVersionTitle,
          code: data.solutionCode,
          timeComplexity: data.timeComplexity,
          spaceComplexity: data.spaceComplexity,
          explanation: data.explanation || "Initial version."
        });

        toast.success("Saved solution to persistent Local Storage!");
        setIsSubmitting(false);
        router.push("/problems");
      }, 800);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header breadcrumb */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => router.push("/problems")}
          className="p-1.5 rounded-lg border border-white/5 bg-white/2 hover:bg-white/5 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">Create Solution Entry</h1>
          <p className="text-xs text-slate-400 mt-0.5">Design a new structured coding profile inside your knowledge base.</p>
        </div>
      </div>

      {/* Grid splits */}
      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Form Grid */}
        <div className="glass-premium rounded-xl p-5 border border-white/5 space-y-4 lg:col-span-5">
          <div className="border-b border-white/5 pb-3">
            <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-400 flex items-center gap-2">
              <Info className="w-4 h-4" />
              Problem Details & Metadata
            </h2>
          </div>

          {/* LeetCode URL & Fetch Action */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">LeetCode Problem URL <span className="text-rose-500 ml-0.5">*</span></label>
            <div className="flex gap-2">
              <input
                {...register("leetcodeUrl")}
                type="text"
                placeholder="https://leetcode.com/problems/two-sum/"
                className="flex-1 px-3 py-2 rounded-lg text-xs text-white glass-input outline-none"
              />
              <button
                type="button"
                onClick={handleAutoFetch}
                disabled={isFetching}
                className="px-3 py-2 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/20 text-xs font-bold rounded-lg cursor-pointer flex items-center gap-1 active:scale-95 transition-all"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Fetch
              </button>
            </div>
            {errors.leetcodeUrl && (
              <p className="text-[10px] text-rose-500 mt-1 font-semibold">{errors.leetcodeUrl.message}</p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            {/* Problem Number */}
            <div className="col-span-1">
              <label className="block text-[10px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">Number <span className="text-rose-500 ml-0.5">*</span></label>
              <input
                {...register("problemNumber", { valueAsNumber: true })}
                type="number"
                placeholder="1"
                className="w-full px-3 py-2 rounded-lg text-xs text-white glass-input outline-none"
              />
              {errors.problemNumber && (
                <p className="text-[10px] text-rose-500 mt-1 font-semibold">{errors.problemNumber.message}</p>
              )}
            </div>

            {/* Problem Difficulty */}
            <div className="col-span-2">
              <label className="block text-[10px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">Difficulty <span className="text-rose-500 ml-0.5">*</span></label>
              <select
                {...register("difficulty")}
                className="w-full px-3 py-2 rounded-lg text-xs text-white bg-slate-900 border border-white/8 outline-none"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
          </div>

          {/* Problem Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Problem Title <span className="text-rose-500 ml-0.5">*</span></label>
            <input
              {...register("problemTitle")}
              type="text"
              placeholder="e.g. Two Sum"
              className="w-full px-3 py-2 rounded-lg text-xs text-white glass-input outline-none"
            />
            {errors.problemTitle && (
              <p className="text-[10px] text-rose-500 mt-1 font-semibold">{errors.problemTitle.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Programming Language */}
            <div>
              <label className="block text-[10px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">Language <span className="text-rose-500 ml-0.5">*</span></label>
              <select
                {...register("programmingLanguage")}
                className="w-full px-3 py-2 rounded-lg text-xs text-white bg-slate-900 border border-white/8 outline-none"
              >
                <option value="TypeScript">TypeScript</option>
                <option value="JavaScript">JavaScript</option>
                <option value="Python">Python</option>
                <option value="Java">Java</option>
                <option value="C++">C++</option>
                <option value="Go">Go</option>
                <option value="Rust">Rust</option>
              </select>
            </div>

            {/* Commit Message */}
            <div>
              <label className="block text-[10px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">Version Note <span className="text-rose-500 ml-0.5">*</span></label>
              <input
                {...register("firstVersionTitle")}
                type="text"
                placeholder="e.g., Brute Force"
                className="w-full px-3 py-2 rounded-lg text-xs text-white glass-input outline-none"
              />
              {errors.firstVersionTitle && (
                <p className="text-[10px] text-rose-500 mt-1 font-semibold">{errors.firstVersionTitle.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Time Complexity */}
            <div>
              <label className="block text-[10px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">Time Complexity <span className="text-rose-500 ml-0.5">*</span></label>
              <input
                {...register("timeComplexity")}
                type="text"
                placeholder="e.g. O(N)"
                className="w-full px-3 py-2 rounded-lg text-xs text-white glass-input outline-none"
              />
              {errors.timeComplexity && (
                <p className="text-[10px] text-rose-500 mt-1 font-semibold">{errors.timeComplexity.message}</p>
              )}
            </div>

            {/* Space Complexity */}
            <div>
              <label className="block text-[10px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">Space Complexity <span className="text-rose-500 ml-0.5">*</span></label>
              <input
                {...register("spaceComplexity")}
                type="text"
                placeholder="e.g. O(1)"
                className="w-full px-3 py-2 rounded-lg text-xs text-white glass-input outline-none"
              />
              {errors.spaceComplexity && (
                <p className="text-[10px] text-rose-500 mt-1 font-semibold">{errors.spaceComplexity.message}</p>
              )}
            </div>
          </div>

          {/* Topic Tags Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Topic Tags (comma-separated)</label>
            <input
              {...register("topicTagsInput")}
              type="text"
              placeholder="e.g. Arrays, Hash Table, Two Pointers"
              className="w-full px-3 py-2 rounded-lg text-xs text-white glass-input outline-none"
            />
          </div>

          {/* Company Tags Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Company Tags (comma-separated)</label>
            <input
              {...register("companyTagsInput")}
              type="text"
              placeholder="e.g. Google, Meta, Amazon"
              className="w-full px-3 py-2 rounded-lg text-xs text-white glass-input outline-none"
            />
          </div>

          {/* Save Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 rounded-lg text-sm font-semibold text-white bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 transition-all duration-200 shadow-md shadow-indigo-500/20 active:scale-[0.98] disabled:opacity-50 disabled:scale-100 flex items-center justify-center gap-2 cursor-pointer mt-4"
          >
            {isSubmitting ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Save className="w-4 h-4" />
                Register Solution
              </>
            )}
          </button>
        </div>

        {/* Right Code Workbench Tabs Grid */}
        <div className="lg:col-span-7 flex flex-col gap-4 h-full">
          {/* Workspace Tabs Header */}
          <div className="flex border-b border-white/5 pb-0.5 gap-2 select-none">
            {[
              { id: "code", label: "Monaco Code Editor", icon: Code2 },
              { id: "explanation", label: "Algorithm Explanation", icon: FileText },
              { id: "mistakes", label: "Mistakes Made", icon: AlertTriangle }
            ].map(tab => {
              const active = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-4 py-2 border-b-2 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                    active 
                      ? "border-indigo-500 text-white" 
                      : "border-transparent text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Workspace Content */}
          <div className="flex-1 min-h-[460px] relative">
            {/* Tab 1: Code editor */}
            {activeTab === "code" && (
              <div className="absolute inset-0 flex flex-col">
                <Controller
                  name="solutionCode"
                  control={control}
                  render={({ field }) => (
                    <MonacoEditor
                      code={field.value}
                      onChange={field.onChange}
                      language={watch("programmingLanguage")}
                    />
                  )}
                />
                {errors.solutionCode && (
                  <p className="text-[10px] text-rose-500 mt-1 font-semibold">{errors.solutionCode.message}</p>
                )}
              </div>
            )}

            {/* Tab 2: Explanation notes */}
            {activeTab === "explanation" && (
              <div className="absolute inset-0 flex flex-col p-4 rounded-xl border border-white/5 bg-[#0a0a10] space-y-3">
                <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                  <Info className="w-3.5 h-3.5 text-indigo-400" />
                  Algorithmic Explanation (Supports Markdown & Mermaid rendering)
                </div>
                <textarea
                  {...register("explanation")}
                  placeholder="Describe your algorithm steps here. You can use standard Markdown and Mermaid syntax! E.g.
  
  ```mermaid
  graph TD
    A[Start] --> B[Visit Node]
  ```
  "
                  className="flex-1 w-full bg-transparent border-none outline-none resize-none text-xs text-slate-200 custom-scrollbar"
                />
              </div>
            )}

            {/* Tab 3: Mistakes made */}
            {activeTab === "mistakes" && (
              <div className="absolute inset-0 flex flex-col p-4 rounded-xl border border-white/5 bg-[#0a0a10] space-y-3">
                <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                  Mistakes Made & Boundary Failures
                </div>
                <textarea
                  {...register("mistakesMade")}
                  placeholder="List any boundary conditions that failed, pointer errors, array shifting edge-cases, or other critical bugs you encountered before arriving at this optimal approach..."
                  className="flex-1 w-full bg-transparent border-none outline-none resize-none text-xs text-slate-200 custom-scrollbar"
                />
              </div>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
