import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { UserProfile } from "@/types/user";
import { SolutionEntry, SolutionVersion } from "@/types/solution";
import { Collection, CollectionItem } from "@/types/collection";
import { RevisionRecord } from "@/types/revision";
import { ActivityEvent } from "@/types/user";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import { doc, updateDoc } from "firebase/firestore";


// Preloaded mock solutions to give the recruiter an incredible immediate experience
const PRELOADED_SOLUTIONS: SolutionEntry[] = [
  {
    id: "two-sum",
    userId: "mock-user",
    problemNumber: 1,
    problemTitle: "Two Sum",
    leetcodeUrl: "https://leetcode.com/problems/two-sum/",
    difficulty: "Easy",
    programmingLanguage: "TypeScript",
    solutionCode: `function twoSum(nums: number[], target: number): number[] {\n    const map = new Map<number, number>();\n    for (let i = 0; i < nums.length; i++) {\n        const complement = target - nums[i];\n        if (map.has(complement)) {\n            return [map.get(complement)!, i];\n        }\n        map.set(nums[i], i);\n    }\n    return [];\n}`,
    timeComplexity: "O(N)",
    spaceComplexity: "O(N)",
    explanation: "Use a Hash Map to store the index of elements we have visited so far. For each number, calculate its `complement` (target - number) and check if it already exists in our map.",
    notes: "Perfect warm-up question. Make sure to discuss the trade-offs of using a Hash Map (space complexity O(N)) vs brute force (time complexity O(N^2)).",
    mistakesMade: "Initially forgot that we cannot use the same element twice.",
    topicTags: ["Arrays", "Hash Table"],
    companyTags: ["Google", "Amazon", "Microsoft", "Meta"],
    revisionStatus: "Mastered",
    favoriteStatus: true,
    archived: false,
    createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now() - 5 * 24 * 60 * 60 * 1000,
  },
  {
    id: "add-two-numbers",
    userId: "mock-user",
    problemNumber: 2,
    problemTitle: "Add Two Numbers",
    leetcodeUrl: "https://leetcode.com/problems/add-two-numbers/",
    difficulty: "Medium",
    programmingLanguage: "Python",
    solutionCode: `# Definition for singly-linked list.\n# class ListNode:\n#     def __init__(self, val=0, next=None):\n#         self.val = val\n#         self.next = next\nclass Solution:\n    def addTwoNumbers(self, l1: Optional[ListNode], l2: Optional[ListNode]) -> Optional[ListNode]:\n        dummy = ListNode(0)\n        curr = dummy\n        carry = 0\n        \n        while l1 or l2 or carry:\n            val1 = l1.val if l1 else 0\n            val2 = l2.val if l2 else 0\n            \n            # Calculate new value and carry\n            total = val1 + val2 + carry\n            carry = total // 10\n            val = total % 10\n            \n            curr.next = ListNode(val)\n            curr = curr.next\n            \n            l1 = l1.next if l1 else None\n            l2 = l2.next if l2 else None\n            \n        return dummy.next`,
    timeComplexity: "O(max(N, M))",
    spaceComplexity: "O(max(N, M))",
    explanation: "Keep track of the `carry` value and simulate the manual column addition from grade school. Loop through the lists until both lists are exhausted and carry becomes 0.",
    notes: "Linked List math addition. Be careful with boundary checks when traversing l1 and l2, and make sure to append the final carry node if it remains > 0.",
    mistakesMade: "Forgot to check the final carry value at the end of the loop, which led to missing the last node (e.g. 500 + 500 = 000 instead of 1000).",
    topicTags: ["Linked List", "Math"],
    companyTags: ["Amazon", "Microsoft", "Google"],
    revisionStatus: "Learning",
    favoriteStatus: false,
    archived: false,
    createdAt: Date.now() - 3 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now() - 3 * 24 * 60 * 60 * 1000,
  },
  {
    id: "lru-cache",
    userId: "mock-user",
    problemNumber: 146,
    problemTitle: "LRU Cache",
    leetcodeUrl: "https://leetcode.com/problems/lru-cache/",
    difficulty: "Hard",
    programmingLanguage: "Java",
    solutionCode: `class LRUCache {\n    class Node {\n        int key, value;\n        Node prev, next;\n        Node(int k, int v) { this.key = k; this.value = v; }\n    }\n    \n    private final int capacity;\n    private final Map<Integer, Node> map;\n    private final Node head, tail;\n\n    public LRUCache(int capacity) {\n        this.capacity = capacity;\n        this.map = new HashMap<>();\n        this.head = new Node(0, 0);\n        this.tail = new Node(0, 0);\n        head.next = tail;\n        tail.prev = head;\n    }\n    \n    public int get(int key) {\n        if (map.containsKey(key)) {\n            Node node = map.get(key);\n            remove(node);\n            insert(node);\n            return node.value;\n        }\n        return -1;\n    }\n    \n    public void put(int key, int value) {\n        if (map.containsKey(key)) {\n            remove(map.get(key));\n        }\n        if (map.size() == capacity) {\n            remove(tail.prev);\n        }\n        insert(new Node(key, value));\n    }\n    \n    private void remove(Node node) {\n        map.remove(node.key);\n        node.prev.next = node.next;\n        node.next.prev = node.prev;\n    }\n    \n    private void insert(Node node) {\n        map.put(node.key, node);\n        node.next = head.next;\n        node.next.prev = node;\n        head.next = node;\n        node.prev = head;\n    }\n}`,
    timeComplexity: "O(1) both",
    spaceComplexity: "O(Capacity)",
    explanation: "Use a combination of a Doubly Linked List (to keep track of order in O(1)) and a Hash Map (for lookup in O(1)). Move accessed nodes to the head and evict from the tail.",
    notes: "Classic System Design + Algorithm interview problem. Crucial to draw the state of the nodes and maps to explain clearly.",
    mistakesMade: "Made pointer errors in the `remove` function, causing nodes to detach incorrectly and creating a memory leak.",
    topicTags: ["Design", "Doubly-Linked List", "Hash Table"],
    companyTags: ["Google", "Amazon", "Microsoft", "Meta", "Netflix", "Apple"],
    revisionStatus: "Need Revision",
    favoriteStatus: true,
    archived: false,
    createdAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
  },
  {
    id: "debounce",
    userId: "mock-user",
    problemNumber: 2623,
    problemTitle: "Debounce Function",
    leetcodeUrl: "https://leetcode.com/problems/debounce/",
    difficulty: "Easy",
    programmingLanguage: "TypeScript",
    solutionCode: `function debounce<T extends (...args: any[]) => void>(func: T, wait: number): (...args: Parameters<T>) => void {\n    let timeoutId: ReturnType<typeof setTimeout> | null = null;\n    return function(...args: Parameters<T>) {\n        if (timeoutId !== null) {\n            clearTimeout(timeoutId);\n        }\n        timeoutId = setTimeout(() => {\n            func(...args);\n        }, wait);\n    };\n}`,
    timeComplexity: "O(1)",
    spaceComplexity: "O(1)",
    explanation: "Use \`setTimeout\` to delay function execution. When the debounced function is invoked, clear any existing timeout using \`clearTimeout\` before scheduling the next execution. This ensures that the original function is only called after \`wait\` milliseconds have elapsed since the last invocation.",
    notes: "A foundational frontend question assessing your familiarity with Javascript's event loop, lexical scope closures, and window timers API.",
    mistakesMade: "Initially forgot to capture the timeout return handler type correctly in TypeScript, leading to compiler alerts.",
    topicTags: ["Web Development", "Event Loop", "TypeScript", "Performance"],
    companyTags: ["Google", "Amazon", "Meta"],
    revisionStatus: "Learning",
    favoriteStatus: true,
    archived: false,
    createdAt: Date.now() - 4 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now() - 4 * 24 * 60 * 60 * 1000,
  },
  {
    id: "use-fetch",
    userId: "mock-user",
    problemNumber: 1002,
    problemTitle: "Custom useFetch Hook",
    leetcodeUrl: "https://leetcode.com/problems/custom-hook/",
    difficulty: "Medium",
    programmingLanguage: "TypeScript",
    solutionCode: `import { useState, useEffect, useRef } from 'react';\n\ninterface FetchState<T> {\n    data: T | null;\n    loading: boolean;\n    error: Error | null;\n}\n\nfunction useFetch<T = any>(url: string, options?: RequestInit): FetchState<T> {\n    const [state, setState] = useState<FetchState<T>>({ data: null, loading: true, error: null });\n    const cache = useRef<Record<string, T>>({});\n\n    useEffect(() => {\n        if (!url) return;\n        let active = true;\n        \n        if (cache.current[url]) {\n            setState({ data: cache.current[url], loading: false, error: null });\n            return;\n        }\n        \n        setState({ data: null, loading: true, error: null });\n        const controller = new AbortController();\n        \n        fetch(url, { ...options, signal: controller.signal })\n            .then(res => res.json())\n            .then(data => {\n                if (!active) return;\n                cache.current[url] = data;\n                setState({ data, loading: false, error: null });\n            })\n            .catch(error => {\n                if (!active) return;\n                if (error.name !== 'AbortError') {\n                    setState({ data: null, loading: false, error });\n                }\n            });\n            \n        return () => {\n            active = false;\n            controller.abort();\n        };\n    }, [url, options]);\n\n    return state;\n}`,
    timeComplexity: "O(1) request initialization",
    spaceComplexity: "O(U) caching bounds where U represents unique URL strings",
    explanation: "Create a custom Hook in React for asynchronous data fetching. Includes standard state indicators (\`loading\`, \`data\`, \`error\`), response caching using a \`useRef\` dictionary to prevent duplicate network calls, and network request cancellation using an \`AbortController\` signal to completely avoid state race conditions during quick component unmounts.",
    notes: "React Hooks state-management. Be extremely careful to declare proper cleanup handlers returning from useEffect to cancel out-of-order responses.",
    mistakesMade: "Forgot to check if component remains mounted before updating local hooks state, raising memory leak warnings in console logs.",
    topicTags: ["Web Development", "React Hooks", "TypeScript", "State Management"],
    companyTags: ["Meta", "Netflix", "Google"],
    revisionStatus: "Need Revision",
    favoriteStatus: false,
    archived: false,
    createdAt: Date.now() - 3 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now() - 3 * 24 * 60 * 60 * 1000,
  },
  {
    id: "cosine-similarity",
    userId: "mock-user",
    problemNumber: 1496,
    problemTitle: "Cosine Similarity",
    leetcodeUrl: "https://leetcode.com/problems/cosine-similarity/",
    difficulty: "Easy",
    programmingLanguage: "Python",
    solutionCode: `import math\n\ndef cosine_similarity(v1: list[float], v2: list[float]) -> float:\n    dot_product = sum(a * b for a, b in zip(v1, v2))\n    norm_v1 = math.sqrt(sum(a * a for a in v1))\n    norm_v2 = math.sqrt(sum(b * b for b in v2))\n    if norm_v1 == 0 or norm_v2 == 0:\n        return 0.0\n    return dot_product / (norm_v1 * norm_v2)`,
    timeComplexity: "O(D) where D represents the vector embedding dimension sizing",
    spaceComplexity: "O(1) constant auxiliary workspace",
    explanation: "Measure the cosine of the angle between two non-zero vectors in an inner product space. Defined as the dot product divided by the product of their L2 norms. We explicitly handle the empty or completely zero vector bounds check to prevent \`ZeroDivisionError\` faults during projection alignments.",
    notes: "A key math component inside NLP word embeddings and neural search vector indexing platforms.",
    mistakesMade: "Forgot the edge-case vectors completely filled with zero values, triggering float division exceptions.",
    topicTags: ["AI/ML", "Vectors", "Math", "Python"],
    companyTags: ["Google", "Microsoft", "Meta"],
    revisionStatus: "Mastered",
    favoriteStatus: true,
    archived: false,
    createdAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
  },
  {
    id: "simple-tokenizer",
    userId: "mock-user",
    problemNumber: 1497,
    problemTitle: "Simple Text Tokenizer",
    leetcodeUrl: "https://leetcode.com/problems/text-tokenizer/",
    difficulty: "Medium",
    programmingLanguage: "Python",
    solutionCode: `import re\n\nclass Tokenizer:\n    def __init__(self, vocab: dict[str, int]):\n        self.vocab = vocab\n        self.inverse_vocab = {v: k for k, v in vocab.items()}\n\n    def tokenize(self, text: str) -> list[int]:\n        cleaned = text.lower().strip()\n        tokens = re.findall(r"\\w+|[^\\w\\s]", cleaned)\n        \n        encoded = [self.vocab.get("[CLS]", 1)]\n        for t in tokens:\n            encoded.append(self.vocab.get(t, self.vocab.get("[UNK]", 0)))\n        encoded.append(self.vocab.get("[SEP]", 2))\n        return encoded`,
    timeComplexity: "O(L) linear time scanning string content",
    spaceComplexity: "O(N) for tokens arrays storage allocation",
    explanation: "Simulate a NLP transformer pre-processor text tokenizer. Formats sentences, tokenizes punctuation and alphanumeric substrings using a regex pattern, maps tokens to vocabulary indices, and automatically wraps tokens in special BERT-like boundary tags (\`[CLS]\`, \`[SEP]\`) while resolving unregistered words to the \`[UNK]\` tag index.",
    notes: "Foundational structure inside Large Language Models (LLMs) before passing inputs to embedding layers.",
    mistakesMade: "Regex pattern missed punctuation bounds, which joined punctuation to adjacent words in initial runs.",
    topicTags: ["AI/ML", "NLP", "Python", "Data Processing"],
    companyTags: ["Google", "Meta", "Amazon"],
    revisionStatus: "Learning",
    favoriteStatus: false,
    archived: false,
    createdAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
  },
  {
    id: "promise-pool",
    userId: "mock-user",
    problemNumber: 2636,
    problemTitle: "Promise Pool Concurrency Limiter",
    leetcodeUrl: "https://leetcode.com/problems/promise-pool/",
    difficulty: "Hard",
    programmingLanguage: "TypeScript",
    solutionCode: `async function promisePool<T>(functions: (() => Promise<T>)[], n: number): Promise<T[]> {\n    const results: T[] = [];\n    const executing: Promise<void>[] = [];\n    let i = 0;\n\n    async function runNext(): Promise<void> {\n        if (i === functions.length) return;\n        const currentIndex = i++;\n        const promise = functions[currentIndex]().then((res) => {\n            results[currentIndex] = res;\n        });\n        executing.push(promise);\n        \n        const cleanPromise: Promise<void> = promise.then(() => {\n            executing.splice(executing.indexOf(cleanPromise), 1);\n        });\n        \n        if (executing.length >= n) {\n            await Promise.race(executing);\n        }\n        return runNext();\n    }\n\n    const initialPromises = Array(Math.min(n, functions.length)).fill(null).map(() => runNext());\n    await Promise.all(initialPromises);\n    return results;\n}`,
    timeComplexity: "O(T) linear scaling with total queue length",
    spaceComplexity: "O(N) for maximum concurrent active workers bounds",
    explanation: "Execute an array of asynchronous tasks with a concurrency threshold \`n\`. We initialize \`n\` workers and dynamically fetch and execute tasks from the index queue as soon as an active promise resolves (using \`Promise.race(executing)\`). Ensures constant pool load and returns ordered resolutions array.",
    notes: "Excellent concurrency question measuring your ability to optimize resource loads in rate-limited browser nodes.",
    mistakesMade: "Used a simple Promise.all which executed all promises in parallel, exceeding concurrency threshold limits.",
    topicTags: ["Asynchronous", "Concurrency", "TypeScript", "Queue Design"],
    companyTags: ["Google", "Microsoft", "Uber", "Amazon"],
    revisionStatus: "Need Revision",
    favoriteStatus: true,
    archived: false,
    createdAt: Date.now() - 12 * 60 * 60 * 1000,
    updatedAt: Date.now() - 12 * 60 * 60 * 1000,
  }
];

const PRELOADED_COLLECTIONS: Collection[] = [
  {
    id: "blind-75",
    userId: "mock-user",
    name: "Blind 75",
    description: "The classic curriculum for cracking FAANG technical interviews.",
    isCustom: false,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: "neetcode-150",
    userId: "mock-user",
    name: "NeetCode 150",
    description: "Expanded roadmap detailing essential algorithm categories.",
    isCustom: false,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: "faang-top",
    userId: "mock-user",
    name: "FAANG Top Picks",
    description: "Highly recurring questions asked recently at Google, Meta, and Netflix.",
    isCustom: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
];

const PRELOADED_COLLECTION_ITEMS: CollectionItem[] = [
  {
    id: "blind-75_two-sum",
    collectionId: "blind-75",
    solutionId: "two-sum",
    userId: "mock-user",
    createdAt: Date.now()
  },
  {
    id: "neetcode-150_two-sum",
    collectionId: "neetcode-150",
    solutionId: "two-sum",
    userId: "mock-user",
    createdAt: Date.now()
  },
  {
    id: "faang-top_two-sum",
    collectionId: "faang-top",
    solutionId: "two-sum",
    userId: "mock-user",
    createdAt: Date.now()
  },
  {
    id: "neetcode-150_add-two-numbers",
    collectionId: "neetcode-150",
    solutionId: "add-two-numbers",
    userId: "mock-user",
    createdAt: Date.now()
  },
  {
    id: "blind-75_lru-cache",
    collectionId: "blind-75",
    solutionId: "lru-cache",
    userId: "mock-user",
    createdAt: Date.now()
  },
  {
    id: "neetcode-150_lru-cache",
    collectionId: "neetcode-150",
    solutionId: "lru-cache",
    userId: "mock-user",
    createdAt: Date.now()
  },
  {
    id: "faang-top_debounce",
    collectionId: "faang-top",
    solutionId: "debounce",
    userId: "mock-user",
    createdAt: Date.now()
  },
  {
    id: "faang-top_cosine-similarity",
    collectionId: "faang-top",
    solutionId: "cosine-similarity",
    userId: "mock-user",
    createdAt: Date.now()
  },
  {
    id: "faang-top_promise-pool",
    collectionId: "faang-top",
    solutionId: "promise-pool",
    userId: "mock-user",
    createdAt: Date.now()
  },
  {
    id: "neetcode-150_use-fetch",
    collectionId: "neetcode-150",
    solutionId: "use-fetch",
    userId: "mock-user",
    createdAt: Date.now()
  },
  {
    id: "neetcode-150_simple-tokenizer",
    collectionId: "neetcode-150",
    solutionId: "simple-tokenizer",
    userId: "mock-user",
    createdAt: Date.now()
  },
  {
    id: "neetcode-150_promise-pool",
    collectionId: "neetcode-150",
    solutionId: "promise-pool",
    userId: "mock-user",
    createdAt: Date.now()
  }
];

const PRELOADED_REVISIONS: RevisionRecord[] = [
  {
    id: "rev-two-sum",
    userId: "mock-user",
    solutionId: "two-sum",
    problemTitle: "Two Sum",
    difficulty: "Easy",
    dueDate: Date.now() + 10 * 24 * 60 * 60 * 1000, // 10 days out
    intervalDays: 14,
    status: "Mastered",
    history: [
      { reviewedAt: Date.now() - 5 * 24 * 60 * 60 * 1000, rating: "easy" }
    ],
    createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now()
  },
  {
    id: "rev-add-two-numbers",
    userId: "mock-user",
    solutionId: "add-two-numbers",
    problemTitle: "Add Two Numbers",
    difficulty: "Medium",
    dueDate: Date.now() + 1 * 24 * 60 * 60 * 1000, // tomorrow
    intervalDays: 3,
    status: "Learning",
    history: [
      { reviewedAt: Date.now() - 3 * 24 * 60 * 60 * 1000, rating: "hard" }
    ],
    createdAt: Date.now() - 3 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now()
  },
  {
    id: "rev-lru-cache",
    userId: "mock-user",
    solutionId: "lru-cache",
    problemTitle: "LRU Cache",
    difficulty: "Hard",
    dueDate: Date.now() - 1 * 24 * 60 * 60 * 1000, // Overdue by 1 day!
    intervalDays: 1,
    status: "Need Revision",
    history: [
      { reviewedAt: Date.now() - 1 * 24 * 60 * 60 * 1000, rating: "again" }
    ],
    createdAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now()
  },
  {
    id: "rev-debounce",
    userId: "mock-user",
    solutionId: "debounce",
    problemTitle: "Debounce Function",
    difficulty: "Easy",
    dueDate: Date.now() - 2 * 24 * 60 * 60 * 1000, // Overdue by 2 days!
    intervalDays: 3,
    status: "Learning",
    history: [
      { reviewedAt: Date.now() - 5 * 24 * 60 * 60 * 1000, rating: "hard" }
    ],
    createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now()
  },
  {
    id: "rev-use-fetch",
    userId: "mock-user",
    solutionId: "use-fetch",
    problemTitle: "Custom useFetch Hook",
    difficulty: "Medium",
    dueDate: Date.now() - 12 * 60 * 60 * 1000, // Overdue by 12 hours!
    intervalDays: 1,
    status: "Need Revision",
    history: [],
    createdAt: Date.now() - 3 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now()
  },
  {
    id: "rev-cosine-similarity",
    userId: "mock-user",
    solutionId: "cosine-similarity",
    problemTitle: "Cosine Similarity",
    difficulty: "Easy",
    dueDate: Date.now() + 14 * 24 * 60 * 60 * 1000, // Due in 14 days
    intervalDays: 30,
    status: "Mastered",
    history: [
      { reviewedAt: Date.now() - 2 * 24 * 60 * 60 * 1000, rating: "easy" }
    ],
    createdAt: Date.now() - 32 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now()
  },
  {
    id: "rev-simple-tokenizer",
    userId: "mock-user",
    solutionId: "simple-tokenizer",
    problemTitle: "Simple Text Tokenizer",
    difficulty: "Medium",
    dueDate: Date.now() + 2 * 24 * 60 * 60 * 1000, // Due in 2 days
    intervalDays: 7,
    status: "Revised",
    history: [
      { reviewedAt: Date.now() - 5 * 24 * 60 * 60 * 1000, rating: "good" }
    ],
    createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now()
  },
  {
    id: "rev-promise-pool",
    userId: "mock-user",
    solutionId: "promise-pool",
    problemTitle: "Promise Pool Concurrency Limiter",
    difficulty: "Hard",
    dueDate: Date.now() - 4 * 24 * 60 * 60 * 1000, // Overdue by 4 days!
    intervalDays: 1,
    status: "Need Revision",
    history: [
      { reviewedAt: Date.now() - 5 * 24 * 60 * 60 * 1000, rating: "again" }
    ],
    createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now()
  }
];

// Preloaded activity over the last 10 days to make the Git Heatmap pop!
const PRELOADED_ACTIVITY = [
  { id: "act-1", userId: "mock-user", date: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString().split("T")[0], count: 2, createdAt: Date.now(), updatedAt: Date.now() },
  { id: "act-2", userId: "mock-user", date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0], count: 3, createdAt: Date.now(), updatedAt: Date.now() },
  { id: "act-3", userId: "mock-user", date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().split("T")[0], count: 1, createdAt: Date.now(), updatedAt: Date.now() },
  { id: "act-4", userId: "mock-user", date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString().split("T")[0], count: 4, createdAt: Date.now(), updatedAt: Date.now() },
  { id: "act-5", userId: "mock-user", date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split("T")[0], count: 2, createdAt: Date.now(), updatedAt: Date.now() },
  { id: "act-6", userId: "mock-user", date: new Date(Date.now()).toISOString().split("T")[0], count: 1, createdAt: Date.now(), updatedAt: Date.now() },
];

const PRELOADED_VERSIONS: Record<string, SolutionVersion[]> = {
  "two-sum": [
    {
      id: "v1",
      userId: "mock-user",
      solutionId: "two-sum",
      versionTitle: "Brute Force O(N^2)",
      code: `function twoSumBruteForce(nums: number[], target: number): number[] {\n    for (let i = 0; i < nums.length; i++) {\n        for (let j = i + 1; j < nums.length; j++) {\n            if (nums[i] + nums[j] === target) {\n                return [i, j];\n            }\n        }\n    }\n    return [];\n}`,
      timeComplexity: "O(N^2)",
      spaceComplexity: "O(1)",
      explanation: "Double nested loops checking every single pair of numbers in the array. Very slow, but uses zero auxiliary memory.",
      createdAt: Date.now() - 6 * 24 * 60 * 60 * 1000
    },
    {
      id: "v2",
      userId: "mock-user",
      solutionId: "two-sum",
      versionTitle: "Optimal Map O(N)",
      code: `function twoSum(nums: number[], target: number): number[] {\n    const map = new Map<number, number>();\n    for (let i = 0; i < nums.length; i++) {\n        const complement = target - nums[i];\n        if (map.has(complement)) {\n            return [map.get(complement)!, i];\n        }\n        map.set(nums[i], i);\n    }\n    return [];\n}`,
      timeComplexity: "O(N)",
      spaceComplexity: "O(N)",
      explanation: "One-pass solution storing values in a Map for instantaneous O(1) lookup speeds. Reduces time complexity from O(N^2) to O(N).",
      createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000
    }
  ],
  "debounce": [
    {
      id: "db-v1",
      userId: "mock-user",
      solutionId: "debounce",
      versionTitle: "Sub-Optimal Timed Delay",
      code: `function debounce(func: Function, wait: number): Function {\n    let timeoutId: any = null;\n    return function(...args: any[]) {\n        // MISSING clearTimeout before scheduling the next invocation!\n        timeoutId = setTimeout(() => {\n            func(...args);\n        }, wait);\n    };\n}`,
      timeComplexity: "O(1)",
      spaceComplexity: "O(1)",
      explanation: "A simple timer scheduling logic that is flawed because it fails to clear existing timeouts, resulting in multiple executions if triggered repeatedly.",
      createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000
    },
    {
      id: "db-v2",
      userId: "mock-user",
      solutionId: "debounce",
      versionTitle: "Optimal Clean Debouncer",
      code: `function debounce<T extends (...args: any[]) => void>(func: T, wait: number): (...args: Parameters<T>) => void {\n    let timeoutId: ReturnType<typeof setTimeout> | null = null;\n    return function(...args: Parameters<T>) {\n        if (timeoutId !== null) {\n            clearTimeout(timeoutId);\n        }\n        timeoutId = setTimeout(() => {\n            func(...args);\n        }, wait);\n    };\n}`,
      timeComplexity: "O(1)",
      spaceComplexity: "O(1)",
      explanation: "Standard correct debouncer using clearTimeout to clear active timers, assuring single execution sequence.",
      createdAt: Date.now() - 4 * 24 * 60 * 60 * 1000
    }
  ],
  "cosine-similarity": [
    {
      id: "cs-v1",
      userId: "mock-user",
      solutionId: "cosine-similarity",
      versionTitle: "Unchecked Matrix Bounds",
      code: `import math\n\ndef cosine_similarity(v1: list[float], v2: list[float]) -> float:\n    # Missing check for zero vectors, will raise ZeroDivisionError\n    dot_product = sum(a * b for a, b in zip(v1, v2))\n    norm_v1 = math.sqrt(sum(a * a for a in v1))\n    norm_v2 = math.sqrt(sum(b * b for b in v2))\n    return dot_product / (norm_v1 * norm_v2)`,
      timeComplexity: "O(D)",
      spaceComplexity: "O(1)",
      explanation: "Computes projection metrics but crashes instantly with a math division error if either input vector contains all zeroes.",
      createdAt: Date.now() - 3 * 24 * 60 * 60 * 1000
    },
    {
      id: "cs-v2",
      userId: "mock-user",
      solutionId: "cosine-similarity",
      versionTitle: "Defensive Zero Check Bounds",
      code: `import math\n\ndef cosine_similarity(v1: list[float], v2: list[float]) -> float:\n    dot_product = sum(a * b for a, b in zip(v1, v2))\n    norm_v1 = math.sqrt(sum(a * a for a in v1))\n    norm_v2 = math.sqrt(sum(b * b for b in v2))\n    if norm_v1 == 0 or norm_v2 == 0:\n        return 0.0\n    return dot_product / (norm_v1 * norm_v2)`,
      timeComplexity: "O(D)",
      spaceComplexity: "O(1)",
      explanation: "Defensive mathematics checking for zero vector lengths before division.",
      createdAt: Date.now() - 2 * 24 * 60 * 60 * 1000
    }
  ],
  "promise-pool": [
    {
      id: "pp-v1",
      userId: "mock-user",
      solutionId: "promise-pool",
      versionTitle: "Unbounded Parallel Promise.all",
      code: `async function promisePool<T>(functions: (() => Promise<T>)[], n: number): Promise<T[]> {\n    // Fails to limit execution concurrency. Runs all tasks in parallel!\n    return Promise.all(functions.map(f => f()));\n}`,
      timeComplexity: "O(T) running in parallel",
      spaceComplexity: "O(T) executing active parallel promises",
      explanation: "Simply calls Promise.all on all functions. This ignores the concurrency bounds limit 'n' entirely, triggering high resource consumption.",
      createdAt: Date.now() - 2 * 24 * 60 * 60 * 1000
    },
    {
      id: "pp-v2",
      userId: "mock-user",
      solutionId: "promise-pool",
      versionTitle: "Optimal Concurrency pool race",
      code: `async function promisePool<T>(functions: (() => Promise<T>)[], n: number): Promise<T[]> {\n    const results: T[] = [];\n    const executing: Promise<void>[] = [];\n    let i = 0;\n\n    async function runNext(): Promise<void> {\n        if (i === functions.length) return;\n        const currentIndex = i++;\n        const promise = functions[currentIndex]().then((res) => {\n            results[currentIndex] = res;\n        });\n        executing.push(promise);\n        \n        const cleanPromise: Promise<void> = promise.then(() => {\n            executing.splice(executing.indexOf(cleanPromise), 1);\n        });\n        \n        if (executing.length >= n) {\n            await Promise.race(executing);\n        }\n        return runNext();\n    }\n\n    const initialPromises = Array(Math.min(n, functions.length)).fill(null).map(() => runNext());\n    await Promise.all(initialPromises);\n    return results;\n}`,
      timeComplexity: "O(T)",
      spaceComplexity: "O(N)",
      explanation: "A proper sliding-window promise queue worker executing up to 'n' promises concurrently.",
      createdAt: Date.now() - 12 * 60 * 60 * 1000
    }
  ]
};

export interface VaultState {
  // Theme & General UI
  theme: "dark" | "light" | "system";
  setTheme: (theme: "dark" | "light" | "system") => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  
  // Auth State
  user: UserProfile | null;
  isAuthenticated: boolean;
  isFirebaseMode: boolean;
  loginMockUser: (username?: string) => void;
  setFirebaseUser: (profile: UserProfile | null) => void;
  logout: () => void;
  updateLeetCodeUsername: (username: string) => void;

  // Search Filters State
  searchTerm: string;
  difficultyFilter: "Easy" | "Medium" | "Hard" | "All";
  languageFilter: string;
  revisionFilter: "All" | "Need Revision" | "Learning" | "Revised" | "Mastered";
  favoriteOnly: boolean;
  topicFilter: string;
  companyFilter: string;
  setFilters: (filters: Partial<Omit<VaultState, "setFilters" | "resetFilters">>) => void;
  resetFilters: () => void;

  // Interview Mode Trackers
  activeCompanyTrack: "Google" | "Amazon" | "Microsoft" | "Meta" | "All";
  setActiveCompanyTrack: (track: "Google" | "Amazon" | "Microsoft" | "Meta" | "All") => void;

  // Mock Database Client Store (for Local fallback mode)
  solutions: SolutionEntry[];
  solutionVersions: Record<string, SolutionVersion[]>;
  collections: Collection[];
  collectionItems: CollectionItem[];
  revisions: RevisionRecord[];
  activity: { id: string; userId: string; date: string; count: number; createdAt: number; updatedAt: number }[];

  // Database Mutators (Dual-mode clients trigger these if Firebase offline/blank)
  addSolution: (entry: SolutionEntry, firstVersion?: Omit<SolutionVersion, "id" | "userId" | "solutionId" | "createdAt">) => void;
  updateSolution: (id: string, updates: Partial<SolutionEntry>) => void;
  deleteSolution: (id: string) => void;
  addSolutionVersion: (solutionId: string, version: Omit<SolutionVersion, "id" | "createdAt" | "solutionId" | "userId">) => void;
  
  addCollection: (name: string, description: string) => string;
  deleteCollection: (id: string) => void;
  toggleCollectionItem: (collectionId: string, solutionId: string) => void;
  
  updateRevisionStatus: (solutionId: string, rating: "again" | "hard" | "good" | "easy") => void;
  incrementActivity: (dateString: string) => void;
}

export const useVaultStore = create<VaultState>()(
  persist(
    (set, get) => ({
      // UI Settings Default
      theme: "dark",
      setTheme: (theme) => set({ theme }),
      commandPaletteOpen: false,
      setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),

      // Dual-Mode Authentication Default
      user: {
        id: "mock-user",
        email: "demo@leetvault.pro",
        displayName: "LeetCode Prep Master",
        photoURL: "",
        leetcodeUsername: "esheng5",
        streak: {
          current: 5,
          longest: 12,
          lastActiveDate: new Date().toISOString().split("T")[0]
        },
        preferences: { theme: "dark", defaultLanguage: "TypeScript" },
        createdAt: Date.now(),
        updatedAt: Date.now()
      },
      isAuthenticated: true, // Auto-login to mock user for instant test-drive!
      isFirebaseMode: false,
      
      loginMockUser: (username) => set({
        isAuthenticated: true,
        isFirebaseMode: false,
        user: {
          id: "mock-user",
          email: "demo@leetvault.pro",
          displayName: "LeetCode Prep Master",
          photoURL: "",
          leetcodeUsername: username || "esheng5",
          streak: {
            current: 5,
            longest: 12,
            lastActiveDate: new Date().toISOString().split("T")[0]
          },
          preferences: { theme: "dark", defaultLanguage: "TypeScript" },
          createdAt: Date.now(),
          updatedAt: Date.now()
        }
      }),

      setFirebaseUser: (profile) => set({
        user: profile,
        isAuthenticated: !!profile,
        isFirebaseMode: !!profile
      }),

      logout: () => set({
        isAuthenticated: false,
        user: null
      }),

      updateLeetCodeUsername: (username) => set((state) => {
        if (!state.user) return state;

        const updatedUser = {
          ...state.user,
          leetcodeUsername: username,
          updatedAt: Date.now()
        };

        if (isFirebaseConfigured && db && state.isFirebaseMode) {
          const userDocRef = doc(db, "users", state.user.id);
          updateDoc(userDocRef, {
            leetcodeUsername: username,
            updatedAt: Date.now()
          }).catch((err) => {
            console.error("Failed to save LeetCode username to Firestore:", err);
          });
        }

        return {
          user: updatedUser
        };
      }),

      // Filters
      searchTerm: "",
      difficultyFilter: "All",
      languageFilter: "All",
      revisionFilter: "All",
      favoriteOnly: false,
      topicFilter: "All",
      companyFilter: "All",

      setFilters: (filters) => set(filters),
      resetFilters: () => set({
        searchTerm: "",
        difficultyFilter: "All",
        languageFilter: "All",
        revisionFilter: "All",
        favoriteOnly: false,
        topicFilter: "All",
        companyFilter: "All"
      }),

      // Interview Mode
      activeCompanyTrack: "All",
      setActiveCompanyTrack: (activeCompanyTrack) => set({ activeCompanyTrack }),

      // Mock Local Database Lists
      solutions: PRELOADED_SOLUTIONS,
      solutionVersions: PRELOADED_VERSIONS,
      collections: PRELOADED_COLLECTIONS,
      collectionItems: PRELOADED_COLLECTION_ITEMS,
      revisions: PRELOADED_REVISIONS,
      activity: PRELOADED_ACTIVITY,

      // Local Database Mutators
      addSolution: (entry, firstVersion) => set((state) => {
        const solutions = [entry, ...state.solutions];
        
        // Setup initial Git-like version if provided
        const newVersions = { ...state.solutionVersions };
        if (firstVersion) {
          newVersions[entry.id] = [
            {
              id: "v1-" + Math.random().toString(36).substring(2, 7),
              userId: entry.userId,
              solutionId: entry.id,
              versionTitle: firstVersion.versionTitle,
              code: firstVersion.code,
              timeComplexity: firstVersion.timeComplexity,
              spaceComplexity: firstVersion.spaceComplexity,
              explanation: firstVersion.explanation,
              createdAt: Date.now()
            }
          ];
        }

        // Add to Revision record as well
        const newRevision: RevisionRecord = {
          id: "rev-" + entry.id,
          userId: entry.userId,
          solutionId: entry.id,
          problemTitle: entry.problemTitle,
          difficulty: entry.difficulty,
          dueDate: Date.now() + 24 * 60 * 60 * 1000, // 1 day interval by default
          intervalDays: 1,
          status: "Need Revision",
          history: [],
          createdAt: Date.now(),
          updatedAt: Date.now()
        };
        const revisions = [newRevision, ...state.revisions];

        // Increment today's activity
        const today = new Date().toISOString().split("T")[0];
        let activityUpdated = false;
        const activity = state.activity.map((act) => {
          if (act.date === today) {
            activityUpdated = true;
            return { ...act, count: act.count + 1, updatedAt: Date.now() };
          }
          return act;
        });

        if (!activityUpdated) {
          activity.push({
            id: "act-" + Math.random().toString(36).substring(2, 9),
            userId: entry.userId,
            date: today,
            count: 1,
            createdAt: Date.now(),
            updatedAt: Date.now()
          });
        }

        return {
          solutions,
          solutionVersions: newVersions,
          revisions,
          activity
        };
      }),

      updateSolution: (id, updates) => set((state) => ({
        solutions: state.solutions.map((sol) =>
          sol.id === id ? { ...sol, ...updates, updatedAt: Date.now() } : sol
        )
      })),

      deleteSolution: (id) => set((state) => ({
        solutions: state.solutions.filter((sol) => sol.id !== id),
        collectionItems: state.collectionItems.filter((item) => item.solutionId !== id),
        revisions: state.revisions.filter((rev) => rev.solutionId !== id)
      })),

      addSolutionVersion: (solutionId, version) => set((state) => {
        const solutionVersions = { ...state.solutionVersions };
        if (!solutionVersions[solutionId]) {
          solutionVersions[solutionId] = [];
        }
        
        const nextVerNum = solutionVersions[solutionId].length + 1;
        const newVer: SolutionVersion = {
          id: `v${nextVerNum}-` + Math.random().toString(36).substring(2, 7),
          solutionId,
          userId: state.user?.id || "mock-user",
          ...version,
          createdAt: Date.now()
        };
        
        solutionVersions[solutionId] = [...solutionVersions[solutionId], newVer];
        
        // Also update primary solution active code
        const solutions = state.solutions.map((sol) => 
          sol.id === solutionId 
            ? { 
                ...sol, 
                solutionCode: version.code, 
                timeComplexity: version.timeComplexity, 
                spaceComplexity: version.spaceComplexity,
                updatedAt: Date.now() 
              } 
            : sol
        );

        return {
          solutionVersions,
          solutions
        };
      }),

      addCollection: (name, description) => {
        const id = "col-" + Math.random().toString(36).substring(2, 9);
        set((state) => ({
          collections: [
            ...state.collections,
            {
              id,
              userId: state.user?.id || "mock-user",
              name,
              description,
              isCustom: true,
              createdAt: Date.now(),
              updatedAt: Date.now()
            }
          ]
        }));
        return id;
      },

      deleteCollection: (id) => set((state) => ({
        collections: state.collections.filter((col) => col.id !== id),
        collectionItems: state.collectionItems.filter((item) => item.collectionId !== id)
      })),

      toggleCollectionItem: (collectionId, solutionId) => set((state) => {
        const exists = state.collectionItems.find(
          (item) => item.collectionId === collectionId && item.solutionId === solutionId
        );
        
        if (exists) {
          return {
            collectionItems: state.collectionItems.filter(
              (item) => !(item.collectionId === collectionId && item.solutionId === solutionId)
            )
          };
        } else {
          return {
            collectionItems: [
              ...state.collectionItems,
              {
                id: `${collectionId}_${solutionId}`,
                collectionId,
                solutionId,
                userId: state.user?.id || "mock-user",
                createdAt: Date.now()
              }
            ]
          };
        }
      }),

      updateRevisionStatus: (solutionId, rating) => set((state) => {
        // Find existing revision record or construct new
        let revisedList = state.revisions.map((rev) => {
          if (rev.solutionId === solutionId) {
            // Recalculate SuperMemo SRS (Spaced Repetition System) Intervals
            // rating: 'again' (reset), 'hard' (slow), 'good' (standard), 'easy' (boost)
            let intervalDays = rev.intervalDays;
            let status: RevisionRecord["status"] = "Learning";

            if (rating === "again") {
              intervalDays = 1;
              status = "Need Revision";
            } else if (rating === "hard") {
              intervalDays = Math.max(1, Math.round(intervalDays * 1.2));
              status = "Learning";
            } else if (rating === "good") {
              intervalDays = intervalDays === 1 ? 3 : intervalDays === 3 ? 7 : intervalDays === 7 ? 14 : 30;
              status = "Revised";
            } else if (rating === "easy") {
              intervalDays = intervalDays === 1 ? 7 : intervalDays === 7 ? 14 : 30;
              status = "Mastered";
            }

            const newHistoryItem = {
              reviewedAt: Date.now(),
              rating,
              notes: `Self rating: ${rating.toUpperCase()}. Next review in ${intervalDays} days.`
            };

            return {
              ...rev,
              intervalDays,
              dueDate: Date.now() + intervalDays * 24 * 60 * 60 * 1000,
              status,
              history: [...rev.history, newHistoryItem],
              updatedAt: Date.now()
            };
          }
          return rev;
        });

        // Sync solution entry status
        const ratingMap: Record<string, SolutionEntry["revisionStatus"]> = {
          again: "Need Revision",
          hard: "Learning",
          good: "Revised",
          easy: "Mastered"
        };

        const solutions = state.solutions.map((sol) =>
          sol.id === solutionId 
            ? { ...sol, revisionStatus: ratingMap[rating], updatedAt: Date.now() } 
            : sol
        );

        return {
          revisions: revisedList,
          solutions
        };
      }),

      incrementActivity: (dateString) => set((state) => {
        let exists = false;
        const activity = state.activity.map((act) => {
          if (act.date === dateString) {
            exists = true;
            return { ...act, count: act.count + 1, updatedAt: Date.now() };
          }
          return act;
        });

        if (!exists) {
          activity.push({
            id: "act-" + Math.random().toString(36).substring(2, 9),
            userId: state.user?.id || "mock-user",
            date: dateString,
            count: 1,
            createdAt: Date.now(),
            updatedAt: Date.now()
          });
        }

        return { activity };
      })
    }),
    {
      name: "leetvault-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
);
