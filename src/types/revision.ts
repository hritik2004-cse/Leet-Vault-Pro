export interface RevisionRecord {
  id: string;
  userId: string;
  solutionId: string;
  problemTitle: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  dueDate: number; // Spaced repetition timestamp
  intervalDays: number; // 1, 3, 7, 14, 30 days
  status: 'Need Revision' | 'Learning' | 'Revised' | 'Mastered';
  history: Array<{
    reviewedAt: number;
    rating: 'again' | 'hard' | 'good' | 'easy';
    notes?: string;
  }>;
  createdAt: number;
  updatedAt: number;
}
