import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export interface QueueItem {
  id: string; // unique item id
  action: "create" | "update" | "delete" | "sync-profile";
  type: "solution" | "solutionVersion" | "collection" | "collectionItem" | "revision" | "activity" | "user";
  payload: any;
  createdAt: number;
}

export interface OfflineSyncState {
  syncQueue: QueueItem[];
  addToQueue: (item: Omit<QueueItem, "id" | "createdAt">) => void;
  removeFromQueue: (id: string) => void;
  clearQueue: () => void;
  isSyncing: boolean;
  setSyncing: (syncing: boolean) => void;
}

export const useOfflineStore = create<OfflineSyncState>()(
  persist(
    (set, get) => ({
      syncQueue: [],
      isSyncing: false,
      
      addToQueue: (item) => set((state) => {
        const newItem: QueueItem = {
          id: Math.random().toString(36).substring(2, 9) + "-" + Date.now(),
          createdAt: Date.now(),
          ...item
        };
        // Avoid duplicate sync profiles
        if (item.action === "sync-profile" && state.syncQueue.some(q => q.action === "sync-profile")) {
          return state;
        }
        return {
          syncQueue: [...state.syncQueue, newItem]
        };
      }),
      
      removeFromQueue: (id) => set((state) => ({
        syncQueue: state.syncQueue.filter((q) => q.id !== id)
      })),
      
      clearQueue: () => set({ syncQueue: [] }),
      
      setSyncing: (isSyncing) => set({ isSyncing })
    }),
    {
      name: "leetvault-offline-queue",
      storage: createJSONStorage(() => localStorage)
    }
  )
);
