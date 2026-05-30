"use server";

import { db, isFirebaseConfigured } from "@/lib/firebase";
import { SolutionEntry, SolutionVersion } from "@/types/solution";
import { collection, doc, setDoc, updateDoc, deleteDoc, getDocs, query, where, addDoc } from "firebase/firestore";

// Server-side helper to verify if Firebase operations are active
const getFirebaseDbOrFallback = () => {
  if (!isFirebaseConfigured || !db) {
    return null;
  }
  return db;
};

export async function addSolutionAction(userId: string, entry: Omit<SolutionEntry, "id" | "userId" | "createdAt" | "updatedAt">, firstVersionTitle?: string) {
  const firestore = getFirebaseDbOrFallback();
  if (!firestore) {
    return { success: false, fallback: true, message: "Firebase not configured. Running in Local Storage Mode." };
  }

  try {
    const solutionId = "sol-" + Math.random().toString(36).substring(2, 9) + "-" + Date.now();
    const solutionDocRef = doc(firestore, "solutions", solutionId);
    
    const newEntry: SolutionEntry = {
      ...entry,
      id: solutionId,
      userId,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    await setDoc(solutionDocRef, newEntry);

    // If first version was specified, write it into the subcollection
    if (firstVersionTitle) {
      const versionId = "v1-" + Math.random().toString(36).substring(2, 7);
      const versionDocRef = doc(firestore, "solutions", solutionId, "versions", versionId);
      
      const newVersion: SolutionVersion = {
        id: versionId,
        userId,
        solutionId,
        versionTitle: firstVersionTitle,
        code: entry.solutionCode,
        timeComplexity: entry.timeComplexity,
        spaceComplexity: entry.spaceComplexity,
        explanation: entry.explanation || "Initial version.",
        createdAt: Date.now()
      };
      
      await setDoc(versionDocRef, newVersion);
    }

    return { success: true, solutionId, data: newEntry };
  } catch (error: any) {
    console.error("Firestore addSolution failed:", error);
    return { success: false, error: error.message };
  }
}

export async function updateSolutionAction(userId: string, solutionId: string, updates: Partial<SolutionEntry>) {
  const firestore = getFirebaseDbOrFallback();
  if (!firestore) {
    return { success: false, fallback: true, message: "Firebase not configured. Running in Local Storage Mode." };
  }

  try {
    const docRef = doc(firestore, "solutions", solutionId);
    
    const formattedUpdates = {
      ...updates,
      updatedAt: Date.now()
    };

    await updateDoc(docRef, formattedUpdates);
    return { success: true };
  } catch (error: any) {
    console.error("Firestore updateSolution failed:", error);
    return { success: false, error: error.message };
  }
}

export async function deleteSolutionAction(userId: string, solutionId: string) {
  const firestore = getFirebaseDbOrFallback();
  if (!firestore) {
    return { success: false, fallback: true, message: "Firebase not configured. Running in Local Storage Mode." };
  }

  try {
    const docRef = doc(firestore, "solutions", solutionId);
    await deleteDoc(docRef);
    
    // Also delete any associated collectionItems
    // Note: In Firestore, parent deletes do not automatically delete subcollections or associated joins.
    // In production we could trigger a function or do batch deletes.
    
    return { success: true };
  } catch (error: any) {
    console.error("Firestore deleteSolution failed:", error);
    return { success: false, error: error.message };
  }
}

export async function addSolutionVersionAction(userId: string, solutionId: string, version: Omit<SolutionVersion, "id" | "userId" | "solutionId" | "createdAt">) {
  const firestore = getFirebaseDbOrFallback();
  if (!firestore) {
    return { success: false, fallback: true, message: "Firebase not configured. Running in Local Storage Mode." };
  }

  try {
    const versionsColRef = collection(firestore, "solutions", solutionId, "versions");
    const versionId = "v" + (Math.random().toString(36).substring(2, 6)) + "-" + Date.now();
    const docRef = doc(versionsColRef, versionId);

    const newVersion: SolutionVersion = {
      ...version,
      id: versionId,
      userId,
      solutionId,
      createdAt: Date.now()
    };

    await setDoc(docRef, newVersion);

    // Update active active solution fields with the latest version code
    const solutionDocRef = doc(firestore, "solutions", solutionId);
    await updateDoc(solutionDocRef, {
      solutionCode: version.code,
      timeComplexity: version.timeComplexity,
      spaceComplexity: version.spaceComplexity,
      updatedAt: Date.now()
    });

    return { success: true, versionId, data: newVersion };
  } catch (error: any) {
    console.error("Firestore addSolutionVersion failed:", error);
    return { success: false, error: error.message };
  }
}

export async function fetchSolutionVersionsAction(solutionId: string) {
  const firestore = getFirebaseDbOrFallback();
  if (!firestore) {
    return { success: false, fallback: true, message: "Firebase not configured. Running in Local Storage Mode." };
  }

  try {
    const versionsColRef = collection(firestore, "solutions", solutionId, "versions");
    const snapshot = await getDocs(versionsColRef);
    const versions = snapshot.docs.map(doc => doc.data() as SolutionVersion);
    return { success: true, data: versions };
  } catch (error: any) {
    console.error("Firestore fetchSolutionVersions failed:", error);
    return { success: false, error: error.message };
  }
}
