export interface Collection {
  id: string;
  userId: string;
  name: string;
  description: string;
  isCustom: boolean; // false for preset tracks like Blind 75 / NeetCode 150
  createdAt: number;
  updatedAt: number;
}

export interface CollectionItem {
  id: string; // generated as collectionId_solutionId
  collectionId: string;
  solutionId: string;
  userId: string;
  createdAt: number;
}
