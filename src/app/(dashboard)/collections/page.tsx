"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useVaultStore } from "@/store/useVaultStore";
import { addCollectionAction, deleteCollectionAction, toggleCollectionItemAction } from "@/actions/collection-actions";
import { toast } from "sonner";
import { 
  Folder, 
  FolderPlus, 
  Trash2, 
  CheckCircle2, 
  ChevronRight, 
  Circle,
  ArrowLeft,
  BookOpen,
  Search,
  Zap,
  Info,
  CheckCheck,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// Curated track question lists for Blind 75 and NeetCode 150
const BLIND_75_TITLES = [
  "Two Sum","Best Time to Buy and Sell Stock","Contains Duplicate","Product of Array Except Self",
  "Maximum Subarray","Maximum Product Subarray","Find Minimum in Rotated Sorted Array",
  "Search in Rotated Sorted Array","3Sum","Container With Most Water",
  "Sum of Two Integers","Number of 1 Bits","Counting Bits","Missing Number","Reverse Bits",
  "Climb Stairs","Coin Change","Longest Increasing Subsequence","Longest Common Subsequence",
  "Word Break","Combination Sum IV","House Robber","House Robber II","Decode Ways",
  "Unique Paths","Jump Game","Insert Interval","Merge Intervals","Non-overlapping Intervals",
  "Meeting Rooms","Meeting Rooms II","Reverse Linked List","Linked List Cycle","Merge Two Sorted Lists",
  "Merge K Sorted Lists","Remove Nth Node From End of List","Reorder List","Add Two Numbers",
  "Invert Binary Tree","Maximum Depth of Binary Tree","Same Tree","Subtree of Another Tree",
  "Lowest Common Ancestor of a BST","Binary Tree Level Order Traversal","Validate Binary Search Tree",
  "Kth Smallest Element in a BST","Construct Binary Tree from Preorder and Inorder Traversal",
  "Binary Tree Maximum Path Sum","Serialize and Deserialize Binary Tree","Maximum Depth of Binary Tree",
  "LRU Cache","Find Median from Data Stream","Kth Largest Element in an Array","Top K Frequent Elements",
  "Encode and Decode Strings","Longest Substring Without Repeating Characters",
  "Longest Repeating Character Replacement","Minimum Window Substring","Valid Anagram",
  "Group Anagrams","Valid Parentheses","Valid Palindrome","Longest Palindromic Substring",
  "Palindromic Substrings","Number of Islands","Clone Graph","Pacific Atlantic Water Flow",
  "Course Schedule","Number of Connected Components in an Undirected Graph",
  "Alien Dictionary","Graph Valid Tree","Course Schedule II","Unique Paths",
  "Climbing Stairs","Set Matrix Zeroes","Spiral Matrix","Rotate Image","Word Search"
];

const NEETCODE_150_EXTRA = [
  "Trapping Rain Water","Gas Station","Hand of Straights","Merge Triplets to Form Target Triplet",
  "Partition Labels","Valid Parenthesis String","Minimum Interval to Include Each Query",
  "Binary Search","Search a 2D Matrix","Koko Eating Bananas","Find Minimum in Rotated Sorted Array",
  "Maximum Rotation","Median of Two Sorted Arrays","Single Number","Reverse Bits","Counting Bits",
  "Missing Number","Sum of Two Integers","Reverse a Linked List","Linked List Cycle",
  "Find the Duplicate Number","Design Linked List","Minimum Stack","Evaluate Reverse Polish Notation",
  "Generate Parentheses","Daily Temperatures","Car Fleet","Largest Rectangle in Histogram",
  "Implement Queue Using Stacks","Implement Stack Using Queues","Design HashMap","Design Min Stack",
  "Permutations","Subsets","Combination Sum","Combination Sum II","Subsets II",
  "Word Search","Palindrome Partitioning","Letter Combinations of a Phone Number","N-Queens",
  "Diameter of Binary Tree","Balanced Binary Tree","Path Sum","Count Good Nodes in Binary Tree",
  "Symmetric Tree","Right Side View of Binary Tree","Count Complete Tree Nodes",
  "Goodness Factor Tree","Time Needed to Inform All Employees","Design Twitter",
  "Snapchat Grid","Rotting Oranges","Walls and Gates","Surrounded Regions","Redundant Connection",
  "Number of Islands","Clone Graph","Pacific Atlantic Water Flow","Word Ladder",
  "Max Area of Island","Cheapest Flights Within K Stops","Network Delay Time","Swim in Rising Water",
  "Reconstruct Itinerary","Min Cost to Connect All Points","Path With Minimum Effort",
  "Longest Increasing Path in a Matrix","Distinct Subsequences","Edit Distance",
  "Interleaving String","Regular Expression Matching","Burst Balloons","Partition Equal Subset Sum",
  "Target Sum","Last Stone Weight II","Ones and Zeroes","Number of LIS","Number of Dice Rolls With Target Sum",
  "Minimum Path Sum","Triangle","Dungeon Game","Cherry Pickup II","Strange Printer","Scramble String"
];

const ALL_NEETCODE_150 = [...new Set([...BLIND_75_TITLES, ...NEETCODE_150_EXTRA])];

export default function CuratedTracksPage() {
  // Zustand states
  const user = useVaultStore((state) => state.user);
  const solutions = useVaultStore((state) => state.solutions);
  const collections = useVaultStore((state) => state.collections);
  const collectionItems = useVaultStore((state) => state.collectionItems);
  const isFirebaseMode = useVaultStore((state) => state.isFirebaseMode);

  // Zustand mutators
  const addCollectionLocal = useVaultStore((state) => state.addCollection);
  const deleteCollectionLocal = useVaultStore((state) => state.deleteCollection);
  const toggleCollectionItemLocal = useVaultStore((state) => state.toggleCollectionItem);

  // Local state
  const [selectedColId, setSelectedColId] = useState<string | null>(null);
  const [newColName, setNewColName] = useState("");
  const [newColDesc, setNewColDesc] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [searchFilter, setSearchFilter] = useState("");
  const [showInfoBanner, setShowInfoBanner] = useState(true);

  const selectedCol = collections.find(c => c.id === selectedColId);

  // All solutions currently linked to selected collection
  const linkedSolutionIds = useMemo(() => {
    return new Set(
      collectionItems
        .filter(item => item.collectionId === selectedColId)
        .map(item => item.solutionId)
    );
  }, [collectionItems, selectedColId]);

  // Filtered solutions for checklist
  const filteredSolutions = useMemo(() => {
    const q = searchFilter.toLowerCase();
    return solutions.filter(sol =>
      sol.problemTitle.toLowerCase().includes(q) ||
      sol.topicTags.some(t => t.toLowerCase().includes(q)) ||
      sol.difficulty.toLowerCase().includes(q)
    );
  }, [solutions, searchFilter]);

  // Unlinked solutions (not yet checked into this folder)
  const unlinkedSolutions = filteredSolutions.filter(s => !linkedSolutionIds.has(s.id));
  const linkedSolutions = filteredSolutions.filter(s => linkedSolutionIds.has(s.id));

  // For curated tracks, show the full question list with solved status
  const getCuratedList = (colId: string): { title: string; solved: boolean; solId?: string }[] => {
    const masterList =
      colId === "blind-75" ? BLIND_75_TITLES :
      colId === "neetcode-150" ? ALL_NEETCODE_150 : null;

    if (!masterList) return [];

    return masterList.map(title => {
      const match = solutions.find(s =>
        s.problemTitle.toLowerCase().includes(title.toLowerCase()) ||
        title.toLowerCase().includes(s.problemTitle.toLowerCase().replace(" (copy)", ""))
      );
      return { title, solved: !!match, solId: match?.id };
    });
  };

  const isCuratedTrack = selectedColId === "blind-75" || selectedColId === "neetcode-150";
  const curatedList = selectedColId ? getCuratedList(selectedColId) : [];

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) {
      toast.error("Please provide a folder name!");
      return;
    }

    toast.loading("Creating study folder...", { id: "col" });

    if (isFirebaseMode && user) {
      try {
        const res = await addCollectionAction(user.id, newColName, newColDesc);
        if (res.success && res.collectionId) {
          toast.success("Successfully created collection in Cloud Firestore!", { id: "col" });
          addCollectionLocal(newColName, newColDesc);
          setNewColName("");
          setNewColDesc("");
          setShowAddForm(false);
        } else {
          toast.error(res.error || "Failed to sync collection.", { id: "col" });
        }
      } catch (err) {
        toast.error("Network write failed.", { id: "col" });
      }
    } else {
      addCollectionLocal(newColName, newColDesc);
      toast.success("Study folder created!", { id: "col" });
      setNewColName("");
      setNewColDesc("");
      setShowAddForm(false);
    }
  };

  const handleDeleteCollection = async (colId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteCollectionLocal(colId);
    toast.success("Study folder deleted.");
    if (selectedColId === colId) setSelectedColId(null);

    if (isFirebaseMode && user) {
      await deleteCollectionAction(user.id, colId);
    }
  };

  const handleToggleItem = async (solId: string) => {
    if (!selectedColId) return;
    toggleCollectionItemLocal(selectedColId, solId);

    const wasLinked = linkedSolutionIds.has(solId);
    toast.success(wasLinked ? "Removed from track." : "✅ Linked to track!");

    if (isFirebaseMode && user) {
      await toggleCollectionItemAction(user.id, selectedColId, solId);
    }
  };

  // Auto-link: check all solutions against curated list
  const handleAutoLink = () => {
    if (!selectedColId) return;
    let linked = 0;
    solutions.forEach(sol => {
      const alreadyLinked = collectionItems.some(
        item => item.collectionId === selectedColId && item.solutionId === sol.id
      );
      if (!alreadyLinked) {
        toggleCollectionItemLocal(selectedColId, sol.id);
        linked++;
      }
    });
    toast.success(linked > 0
      ? `⚡ Auto-linked ${linked} solution${linked > 1 ? "s" : ""} to this track!`
      : "All your solutions are already linked to this track."
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            Curated Tracks & Study Plans
          </h1>
          <p className="text-xs text-slate-400 mt-0.5 font-medium">
            Track your progress across Blind 75, NeetCode 150, and your custom study folders.
          </p>
        </div>

        {!selectedColId && (
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-2 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white rounded-lg shadow-md shadow-indigo-500/10 cursor-pointer active:scale-95 transition-all"
          >
            <FolderPlus className="w-4 h-4" />
            {showAddForm ? "Cancel" : "New Folder"}
          </button>
        )}
      </div>

      {/* CREATE NEW COLLECTION DIALOG FORM */}
      <AnimatePresence>
        {showAddForm && !selectedColId && (
          <motion.form
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            onSubmit={handleCreateCollection}
            className="glass-premium rounded-xl p-5 border border-white/5 space-y-4 max-w-md"
          >
            <div className="border-b border-white/5 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-widest text-indigo-400">Create Study Collection</h3>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Folder Name <span className="text-rose-500 ml-0.5">*</span></label>
              <input
                type="text"
                required
                value={newColName}
                onChange={(e) => setNewColName(e.target.value)}
                placeholder="e.g. Graph Algorithms, Blind 75 Checklist"
                className="w-full px-3 py-2 rounded-lg text-xs text-white glass-input outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Description</label>
              <textarea
                value={newColDesc}
                onChange={(e) => setNewColDesc(e.target.value)}
                placeholder="Provide a brief description of these study items..."
                className="w-full px-3 py-2 rounded-lg text-xs text-white glass-input outline-none h-16 resize-none"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-xs font-semibold text-white rounded-lg cursor-pointer"
            >
              Create
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* WORKSPACE SPLIT */}
      {!selectedColId ? (
        /* MASTER COLLECTION LIST */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 select-none">
          {collections.map((col) => {
            const linkedCount = collectionItems.filter(item => item.collectionId === col.id).length;
            const targetCount = col.id === "blind-75" ? 75 : col.id === "neetcode-150" ? 150 : Math.max(solutions.length, 1);
            const percent = Math.min(100, Math.round((linkedCount / targetCount) * 100));

            // For curated tracks: count how many solutions match by title
            const isCurated = col.id === "blind-75" || col.id === "neetcode-150";
            const masterList = col.id === "blind-75" ? BLIND_75_TITLES : col.id === "neetcode-150" ? ALL_NEETCODE_150 : null;
            const autoSolvedCount = masterList
              ? masterList.filter(title =>
                  solutions.some(s =>
                    s.problemTitle.toLowerCase().includes(title.toLowerCase()) ||
                    title.toLowerCase().includes(s.problemTitle.toLowerCase().replace(" (copy)", ""))
                  )
                ).length
              : linkedCount;

            const displayPercent = isCurated
              ? Math.min(100, Math.round((autoSolvedCount / targetCount) * 100))
              : percent;

            return (
              <motion.div
                key={col.id}
                whileHover={{ y: -2 }}
                onClick={() => setSelectedColId(col.id)}
                className="glass-premium rounded-xl p-5 border border-white/5 flex flex-col justify-between hover:border-white/10 cursor-pointer group transition-all relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 w-full h-[2px] bg-linear-to-r from-transparent via-indigo-500/10 to-transparent" />

                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-lg shrink-0">
                        <Folder className="w-5 h-5" />
                      </div>
                      <div className="overflow-hidden">
                        <h3 className="text-sm font-bold text-slate-100 group-hover:text-indigo-400 transition-colors truncate">
                          {col.name}
                        </h3>
                        <span className="text-[9px] uppercase tracking-wider font-bold text-slate-500">
                          {col.isCustom ? "Custom Folder" : "Curated Track"}
                        </span>
                      </div>
                    </div>

                    {col.isCustom && (
                      <button
                        onClick={(e) => handleDeleteCollection(col.id, e)}
                        className="p-1.5 rounded hover:bg-rose-500/10 text-slate-500 hover:text-rose-400 transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed line-clamp-2 min-h-[32px]">
                    {col.description}
                  </p>

                  {/* Solved count chips */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/5 border border-emerald-500/10 px-2 py-0.5 rounded">
                      {autoSolvedCount} solved
                    </span>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 bg-white/2 border border-white/5 px-2 py-0.5 rounded">
                      {targetCount} total
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="space-y-1.5 mt-5">
                  <div className="flex items-center justify-between text-[10px] font-bold">
                    <span className="text-slate-500 uppercase tracking-wider">Progress</span>
                    <span className="text-indigo-400">{displayPercent}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-white/2 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-linear-to-r from-violet-600 to-indigo-600 rounded-full transition-all duration-700"
                      style={{ width: `${displayPercent || 2}%` }}
                    />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        /* DETAIL CHECKLIST PANEL */
        <div className="space-y-5">
          {/* Back button */}
          <button
            onClick={() => { setSelectedColId(null); setSearchFilter(""); }}
            className="flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer select-none"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Curated Tracks
          </button>

          {/* Folder Header */}
          <div className="glass-premium rounded-xl p-5 border border-white/5 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-white/5 pb-4 flex-wrap gap-y-3">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
                  <Folder className="w-6 h-6" />
                </div>
                <div className="space-y-0.5">
                  <h2 className="text-base font-bold text-white">{selectedCol?.name}</h2>
                  <p className="text-xs text-slate-400 leading-relaxed max-w-lg">{selectedCol?.description}</p>
                </div>
              </div>

              {/* Auto-link button */}
              <button
                onClick={handleAutoLink}
                className="flex items-center gap-2 px-3 py-2 bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/20 text-violet-300 text-xs font-bold rounded-lg cursor-pointer active:scale-95 transition-all"
              >
                <Zap className="w-3.5 h-3.5" />
                Auto-link All My Solutions
              </button>
            </div>

            {/* HOW IT WORKS BANNER (dismissable) */}
            <AnimatePresence>
              {showInfoBanner && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex items-start gap-3 p-3 rounded-xl bg-indigo-500/5 border border-indigo-500/15 text-[10px] text-slate-400 font-medium leading-relaxed"
                >
                  <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    {isCuratedTrack ? (
                      <>
                        <span className="text-indigo-300 font-bold">Curated Track View: </span>
                        The full question list is shown below. ✅ = You have solved and saved that problem in your vault. When you add a new solution whose title matches a track problem, it auto-appears here. Use <span className="text-violet-300 font-bold">Auto-link</span> to connect all your existing solutions to this track at once.
                      </>
                    ) : (
                      <>
                        <span className="text-indigo-300 font-bold">Custom Folder: </span>
                        Tick the checkboxes below to link your saved solutions into this folder. New solutions you add will appear here — just tick them to include them. Use <span className="text-violet-300 font-bold">Auto-link</span> to add all solutions at once.
                      </>
                    )}
                  </div>
                  <button onClick={() => setShowInfoBanner(false)} className="text-slate-600 hover:text-slate-400 shrink-0">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* CURATED TRACK: Full problem list with solved markers */}
            {isCuratedTrack && curatedList.length > 0 ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                    Full Question List — {curatedList.filter(p => p.solved).length} / {curatedList.length} Completed
                  </h3>
                  <div className="flex items-center gap-3 text-[10px] font-semibold">
                    <span className="flex items-center gap-1 text-emerald-400">
                      <CheckCheck className="w-3.5 h-3.5" />
                      {curatedList.filter(p => p.solved).length} Solved
                    </span>
                    <span className="flex items-center gap-1 text-slate-500">
                      <Circle className="w-3.5 h-3.5" />
                      {curatedList.filter(p => !p.solved).length} Remaining
                    </span>
                  </div>
                </div>

                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
                  <input
                    type="text"
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    placeholder="Search problems in this track..."
                    className="w-full pl-9 pr-4 py-2 rounded-lg text-xs text-white glass-input outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[600px] overflow-y-auto custom-scrollbar pr-1">
                  {curatedList
                    .filter(p => !searchFilter || p.title.toLowerCase().includes(searchFilter.toLowerCase()))
                    .map((problem, idx) => (
                    <div
                      key={idx}
                      className={`flex items-center justify-between p-2.5 rounded-lg border transition-all ${
                        problem.solved
                          ? "border-emerald-500/20 bg-emerald-500/3"
                          : "border-white/5 bg-white/1 opacity-60"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        {problem.solved ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-700 shrink-0" />
                        )}
                        <span className={`text-xs font-semibold truncate ${problem.solved ? "text-slate-200" : "text-slate-500"}`}>
                          {problem.title}
                        </span>
                      </div>

                      {problem.solved && problem.solId && (
                        <Link href={`/problems/${problem.solId}`} onClick={(e) => e.stopPropagation()}>
                          <button className="p-1 rounded hover:bg-emerald-500/10 text-slate-500 hover:text-emerald-400 shrink-0">
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* CUSTOM FOLDER: Manual checklist */
              <div className="space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                    Your Solutions — {linkedSolutionIds.size} Linked
                  </h3>
                </div>

                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
                  <input
                    type="text"
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    placeholder="Search by title, difficulty, or topic..."
                    className="w-full pl-9 pr-4 py-2 rounded-lg text-xs text-white glass-input outline-none"
                  />
                </div>

                {solutions.length > 0 ? (
                  <div className="space-y-4">
                    {/* LINKED section */}
                    {linkedSolutions.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-[9px] font-bold uppercase tracking-widest text-emerald-500">
                          ✓ Linked ({linkedSolutions.length})
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {linkedSolutions.map((sol) => (
                            <div
                              key={sol.id}
                              onClick={() => handleToggleItem(sol.id)}
                              className="p-3 rounded-lg border border-emerald-500/25 bg-emerald-500/5 cursor-pointer hover:border-emerald-500/40 transition-all flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 overflow-hidden">
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                <div className="overflow-hidden">
                                  <span className="text-xs font-bold text-slate-200 truncate block">#{sol.problemNumber} {sol.problemTitle}</span>
                                  <span className="text-[9px] text-slate-500">{sol.difficulty} • {sol.programmingLanguage}</span>
                                </div>
                              </div>
                              <Link href={`/problems/${sol.id}`} onClick={(e) => e.stopPropagation()}>
                                <button className="p-1 rounded hover:bg-white/5 text-slate-500 hover:text-slate-300 shrink-0">
                                  <ChevronRight className="w-4 h-4" />
                                </button>
                              </Link>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* NOT LINKED section */}
                    {unlinkedSolutions.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-[9px] font-bold uppercase tracking-widest text-slate-600">
                          Not linked ({unlinkedSolutions.length}) — click to add
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {unlinkedSolutions.map((sol) => (
                            <div
                              key={sol.id}
                              onClick={() => handleToggleItem(sol.id)}
                              className="p-3 rounded-lg border border-white/5 bg-white/1 cursor-pointer hover:border-indigo-500/30 hover:bg-indigo-500/5 transition-all flex items-center justify-between gap-3 opacity-60 hover:opacity-100"
                            >
                              <div className="flex items-center gap-3 overflow-hidden">
                                <Circle className="w-4 h-4 text-slate-600 shrink-0" />
                                <div className="overflow-hidden">
                                  <span className="text-xs font-bold text-slate-300 truncate block">#{sol.problemNumber} {sol.problemTitle}</span>
                                  <span className="text-[9px] text-slate-500">{sol.difficulty} • {sol.programmingLanguage}</span>
                                </div>
                              </div>
                              <Link href={`/problems/${sol.id}`} onClick={(e) => e.stopPropagation()}>
                                <button className="p-1 rounded hover:bg-white/5 text-slate-500 hover:text-slate-300 shrink-0">
                                  <ChevronRight className="w-4 h-4" />
                                </button>
                              </Link>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-10 border border-dashed border-white/5 rounded-lg select-none">
                    <BookOpen className="w-6 h-6 text-slate-600 mx-auto mb-2" />
                    <p className="text-[10px] text-slate-500 font-bold uppercase">No Solutions saved yet</p>
                    <p className="text-[9px] text-slate-600 mt-0.5">Create solved problem entries first to link them to folders.</p>
                    <Link href="/problems/new">
                      <button className="mt-3 px-4 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/20 text-indigo-400 text-xs font-semibold rounded-lg cursor-pointer transition-all">
                        Add First Solution
                      </button>
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
