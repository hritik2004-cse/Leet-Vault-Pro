export interface SolutionVersion {
  id: string;
  userId: string;
  solutionId: string;
  versionTitle: string; // e.g. "Brute Force", "Optimal DP"
  code: string;
  timeComplexity: string;
  spaceComplexity: string;
  explanation: string;
  createdAt: number;
}

export interface SolutionEntry {
  id: string;
  userId: string;
  problemNumber: number;
  problemTitle: string;
  leetcodeUrl: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  programmingLanguage: string;
  solutionCode: string; // current active version code
  timeComplexity: string;
  spaceComplexity: string;
  explanation: string; // markdown notes + Mermaid graphs
  notes: string;
  mistakesMade: string;
  topicTags: string[];
  companyTags: string[];
  revisionStatus: 'Need Revision' | 'Learning' | 'Revised' | 'Mastered';
  favoriteStatus: boolean;
  archived: boolean;
  createdAt: number;
  updatedAt: number;
}
