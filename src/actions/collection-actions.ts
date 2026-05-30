"use server";

import { db, isFirebaseConfigured } from "@/lib/firebase";
import { Collection, CollectionItem } from "@/types/collection";
import { doc, setDoc, deleteDoc, getDocs, collection, query, where } from "firebase/firestore";

const getFirebaseDbOrFallback = () => {
  if (!isFirebaseConfigured || !db) {
    return null;
  }
  return db;
};

export async function addCollectionAction(userId: string, name: string, description: string) {
  const firestore = getFirebaseDbOrFallback();
  if (!firestore) {
    return { success: false, fallback: true, message: "Firebase not configured. Running in Local Storage Mode." };
  }

  try {
    const collectionId = "col-" + Math.random().toString(36).substring(2, 9) + "-" + Date.now();
    const docRef = doc(firestore, "collections", collectionId);
    
    const newCollection: Collection = {
      id: collectionId,
      userId,
      name,
      description,
      isCustom: true,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    await setDoc(docRef, newCollection);
    return { success: true, collectionId, data: newCollection };
  } catch (error: any) {
    console.error("Firestore addCollection failed:", error);
    return { success: false, error: error.message };
  }
}

export async function deleteCollectionAction(userId: string, collectionId: string) {
  const firestore = getFirebaseDbOrFallback();
  if (!firestore) {
    return { success: false, fallback: true, message: "Firebase not configured. Running in Local Storage Mode." };
  }

  try {
    const docRef = doc(firestore, "collections", collectionId);
    await deleteDoc(docRef);

    // Also clean up collectionItems matching this collection
    // Typically done in a Cloud Function or batch process, but can be done client-side or omitted in raw server-actions fallback
    
    return { success: true };
  } catch (error: any) {
    console.error("Firestore deleteCollection failed:", error);
    return { success: false, error: error.message };
  }
}

export async function toggleCollectionItemAction(userId: string, collectionId: string, solutionId: string) {
  const firestore = getFirebaseDbOrFallback();
  if (!firestore) {
    return { success: false, fallback: true, message: "Firebase not configured. Running in Local Storage Mode." };
  }

  try {
    const itemId = `${collectionId}_${solutionId}`;
    const itemDocRef = doc(firestore, "collectionItems", itemId);

    // Check if the item already exists using a quick fetch
    // If it exists, delete it (toggle off), if not, write it (toggle on)
    const itemsCol = collection(firestore, "collectionItems");
    const q = query(itemsCol, where("collectionId", "==", collectionId), where("solutionId", "==", solutionId));
    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      // Exist: toggle off
      await deleteDoc(itemDocRef);
      return { success: true, status: "removed" };
    } else {
      // Does not exist: toggle on
      const newItem: CollectionItem = {
        id: itemId,
        collectionId,
        solutionId,
        userId,
        createdAt: Date.now()
      };
      await setDoc(itemDocRef, newItem);
      return { success: true, status: "added", data: newItem };
    }
  } catch (error: any) {
    console.error("Firestore toggleCollectionItem failed:", error);
    return { success: false, error: error.message };
  }
}
