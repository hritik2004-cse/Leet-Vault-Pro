"use server";

export interface ChatContext {
  totalSolved: number;
  weakestTopic: string;
  strongestTopic: string;
  overdueRevisions: number;
  masteredCount: number;
  companyGoal: string;
  currentStreak: number;
  recentProblems: string[];
}

export async function getChatbotResponseAction(
  message: string,
  context: ChatContext
): Promise<{ success: boolean; reply: string }> {
  const geminiKey = process.env.GEMINI_API_KEY;

  const systemPrompt = `You are LeetBot, a world-class AI learning assistant built into LeetVault Pro — a premium developer learning platform for coding interview preparation.

User's real-time learning stats:
- Problems solved: ${context.totalSolved}
- Current daily streak: ${context.currentStreak} days
- Weakest topic right now: ${context.weakestTopic}
- Strongest topic: ${context.strongestTopic}  
- Overdue SRS revisions: ${context.overdueRevisions}
- Mastered problems: ${context.masteredCount}
- Target company goal: ${context.companyGoal}
- Recently solved: ${context.recentProblems.slice(0, 3).join(", ") || "none yet"}

Your job:
1. Give personalized study recommendations based on their ACTUAL weak topics and revision status
2. Explain DSA concepts clearly with time/space complexity
3. Suggest specific problems based on their company goal and weak areas
4. Coach them on interview strategy and communication
5. Help with LeetVault Pro platform features

Rules:
- Keep responses concise (3-5 sentences for simple questions, slightly longer for complex DSA)
- Always be specific — reference their actual stats when relevant
- Be encouraging and practical
- Never hallucinate problem numbers — suggest concepts/problem names you know exist
- Format: use **bold** for key terms and complexity, use bullet points for lists`;

  if (geminiKey) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: message }] }],
            generationConfig: { temperature: 0.75, maxOutputTokens: 600 }
          })
        }
      );

      if (response.ok) {
        const data = await response.json();
        const reply = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (reply) return { success: true, reply: reply.trim() };
      }
    } catch (e) {
      console.warn("Gemini API unavailable, using semantic fallback engine.");
    }
  }

  // High-fidelity offline semantic engine
  const msg = message.toLowerCase();

  if (msg.includes("revise") || msg.includes("today") || msg.includes("what should i") || msg.includes("schedule")) {
    if (context.overdueRevisions > 0) {
      return { success: true, reply: `📚 You have **${context.overdueRevisions} overdue revision${context.overdueRevisions > 1 ? "s" : ""}** — tackle those first! Head to **SRS Revision** in the sidebar. Your weakest area is **${context.weakestTopic}**, so prioritize those. After revisions, try solving 1 new ${context.weakestTopic} problem to build momentum.` };
    }
    return { success: true, reply: `✅ Your revision queue is clear — great discipline! Today, I'd suggest practicing **${context.weakestTopic}** problems (your current weak spot). Try 2 Easy and 1 Medium to build pattern recognition. Then mark them for SRS review so you don't forget them.` };
  }

  if (msg.includes("weak") || msg.includes("dp") || msg.includes("dynamic programming") || msg.includes("improve")) {
    return { success: true, reply: `Your weakest area is **${context.weakestTopic}**. Build intuition with this progression:\n\n• **Easy**: Climbing Stairs, Fibonacci Number\n• **Medium**: Coin Change, House Robber, Longest Increasing Subsequence\n• **Hard**: Edit Distance, Burst Balloons\n\nSpend 2–3 days per pattern. After each problem, add it to your **SRS Revision** queue.` };
  }

  if (msg.includes("amazon") || msg.includes("google") || msg.includes("meta") || msg.includes("microsoft") || msg.includes("faang") || msg.includes("company")) {
    const co = context.companyGoal !== "All" ? context.companyGoal : "FAANG";
    return { success: true, reply: `For **${co}** prep: focus on **Arrays/Hash Maps** (appears in ~40% of screens), **Trees/Graphs** (common in FAANG onsite), and **System Design** for senior roles. Your strong suit is **${context.strongestTopic}** — keep it sharp with weekly review. Weak spot to fix: **${context.weakestTopic}**. Aim for 3–5 company-tagged problems per day.` };
  }

  if (msg.includes("bfs") || msg.includes("breadth")) {
    return { success: true, reply: `**BFS (Breadth-First Search)** uses a **queue (FIFO)** to explore nodes level by level. **Time: O(V+E), Space: O(V)**. Best for: shortest path in unweighted graphs, finding minimum steps.\n\nClassic problems: Word Ladder, Rotting Oranges, Pacific Atlantic Water Flow, 01 Matrix.` };
  }

  if (msg.includes("dfs") || msg.includes("depth first")) {
    return { success: true, reply: `**DFS (Depth-First Search)** uses a **stack or recursion** to explore as deep as possible before backtracking. **Time: O(V+E), Space: O(H)** where H = height.\n\nBest for: cycle detection, connected components, topological sort.\n\nClassic problems: Number of Islands, Clone Graph, Course Schedule, Path Sum.` };
  }

  if (msg.includes("sliding window")) {
    return { success: true, reply: `**Sliding Window** maintains a range **[left, right]**. Expand right to add elements, shrink left when a condition breaks. Reduces **O(N²) → O(N)**.\n\nUse when: contiguous subarray/substring with a constraint (max sum, unique chars, at most K distinct).\n\nClassic: Longest Substring Without Repeating Characters, Minimum Window Substring, Fruit Into Baskets.` };
  }

  if (msg.includes("two pointer") || msg.includes("2 pointer")) {
    return { success: true, reply: `**Two Pointers** works on sorted arrays. Move from both ends toward center (opposite direction) or both in same direction (fast/slow).\n\nOpposite: 3Sum, Container With Most Water, Valid Palindrome.\nFast/Slow: Find cycle in linked list, Remove Nth Node.\n\nKey: recognize sorted data or cycle detection = two pointers.` };
  }

  if (msg.includes("binary search")) {
    return { success: true, reply: `**Binary Search** works on any **monotonic** space (sorted array, answer space). Template:\n\n\`left=0, right=n-1\` → while left<=right → mid = (l+r)//2 → adjust left/right based on condition.\n\nTime: **O(log N)**. Beyond sorted arrays: Koko Eating Bananas, Find Minimum in Rotated Array, Median of Two Sorted Arrays.` };
  }

  if (msg.includes("streak") || msg.includes("motivation") || msg.includes("stuck")) {
    return { success: true, reply: `🔥 **${context.currentStreak}-day streak!** Consistency is your superpower — 1 problem daily = **365 solved per year**.\n\nWhen stuck: read the problem → think brute force → optimize → code → test edge cases. Don't look at hints for <20 minutes. The struggle builds the pattern recognition you need in interviews.` };
  }

  if (msg.includes("feature") || msg.includes("how") || msg.includes("leetvault") || msg.includes("help")) {
    return { success: true, reply: `LeetVault Pro features:\n\n• **Ctrl+K** — Command Palette (search anything)\n• **SRS Revision** — Spaced repetition scheduler\n• **Learning Map** — Visual topic dependency graph\n• **AI Review** — Get FAANG-level code feedback on solutions\n• **Curated Tracks** — Blind 75 / NeetCode 150 checklists\n• **Interview Log** — Track mock interview sessions\n• **Portfolio** — Shareable profile for recruiters` };
  }

  if (msg.includes("suggest") || msg.includes("next problem") || msg.includes("recommend")) {
    return { success: true, reply: `Based on your profile, I recommend:\n\n1. **${context.weakestTopic} focus** — 2 problems today to fix your weak area\n2. **Revisit** your ${context.overdueRevisions > 0 ? `${context.overdueRevisions} overdue SRS items` : "recently solved problems"}\n3. **${context.companyGoal !== "All" ? context.companyGoal : "FAANG"}-tagged** problems in your vault\n\nGo to Problems Catalog → filter by "${context.weakestTopic}" → sort by Difficulty.` };
  }

  return { success: true, reply: `Hi! I'm **LeetBot** 🤖 — your AI learning assistant. I know your stats (${context.totalSolved} solved, ${context.currentStreak}-day streak, weakest in ${context.weakestTopic}).\n\nTry asking:\n• "What should I revise today?"\n• "Explain sliding window"\n• "Suggest Google questions"\n• "How does SRS work?"` };
}
