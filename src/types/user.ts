export interface UserProfile {
  id: string; // matches Auth uid
  email: string;
  displayName: string;
  photoURL?: string;
  leetcodeUsername?: string;
  username?: string; // short public username for /u/[username] and /portfolio/[username]
  companyGoals?: string[]; // target companies e.g. ["Google", "Amazon"]
  streak: {
    current: number;
    longest: number;
    lastActiveDate: string; // YYYY-MM-DD
  };
  preferences: {
    theme: 'dark' | 'light' | 'system';
    defaultLanguage: string;
  };
  createdAt: number;
  updatedAt: number;
}

export interface ActivityEvent {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  count: number;
  createdAt: number;
  updatedAt: number;
}

