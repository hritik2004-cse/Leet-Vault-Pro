"use server";

import { db, isFirebaseConfigured } from "@/lib/firebase";
import { RevisionRecord } from "@/types/revision";
import { doc, updateDoc, setDoc, getDoc } from "firebase/firestore";

const getFirebaseDbOrFallback = () => {
  if (!isFirebaseConfigured || !db) {
    return null;
  }
  return db;
};

export async function updateRevisionStatusAction(userId: string, solutionId: string, rating: "again" | "hard" | "good" | "easy") {
  const firestore = getFirebaseDbOrFallback();
  if (!firestore) {
    return { success: false, fallback: true, message: "Firebase not configured. Running in Local Storage Mode." };
  }

  try {
    const revisionId = `rev-${solutionId}`;
    const docRef = doc(firestore, "revisions", revisionId);
    const docSnap = await getDoc(docRef);

    let intervalDays = 1;
    let currentRecord: Partial<RevisionRecord> = {};

    if (docSnap.exists()) {
      currentRecord = docSnap.data() as RevisionRecord;
      intervalDays = (currentRecord.intervalDays) || 1;
    }

    let nextInterval = intervalDays;
    let status: RevisionRecord["status"] = "Learning";

    if (rating === "again") {
      nextInterval = 1;
      status = "Need Revision";
    } else if (rating === "hard") {
      nextInterval = Math.max(1, Math.round(intervalDays * 1.2));
      status = "Learning";
    } else if (rating === "good") {
      nextInterval = intervalDays === 1 ? 3 : intervalDays === 3 ? 7 : intervalDays === 7 ? 14 : 30;
      status = "Revised";
    } else if (rating === "easy") {
      nextInterval = intervalDays === 1 ? 7 : intervalDays === 7 ? 14 : 30;
      status = "Mastered";
    }

    const historyEntry = {
      reviewedAt: Date.now(),
      rating,
      notes: `Review rated as ${rating.toUpperCase()}. Next interval is ${nextInterval} days.`
    };

    const updatedHistory = currentRecord.history ? [...currentRecord.history, historyEntry] : [historyEntry];

    const updatedRecord: Partial<RevisionRecord> = {
      intervalDays: nextInterval,
      dueDate: Date.now() + nextInterval * 24 * 60 * 60 * 1000,
      status,
      history: updatedHistory,
      updatedAt: Date.now()
    };

    if (docSnap.exists()) {
      await updateDoc(docRef, updatedRecord);
    } else {
      // If revision record did not exist for some reason, create it fully
      const fullRecord: RevisionRecord = {
        id: revisionId,
        userId,
        solutionId,
        problemTitle: updatesForSolution(solutionId) || "LeetCode Problem", // helper or fallback
        difficulty: "Medium",
        dueDate: Date.now() + nextInterval * 24 * 60 * 60 * 1000,
        intervalDays: nextInterval,
        status,
        history: [historyEntry],
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      await setDoc(docRef, fullRecord);
    }

    // Also update the main solution document status
    const solutionMap: Record<string, "Need Revision" | "Learning" | "Revised" | "Mastered"> = {
      again: "Need Revision",
      hard: "Learning",
      good: "Revised",
      easy: "Mastered"
    };

    const solutionDocRef = doc(firestore, "solutions", solutionId);
    await updateDoc(solutionDocRef, {
      revisionStatus: solutionMap[rating],
      updatedAt: Date.now()
    });

    return { success: true, intervalDays: nextInterval, dueDate: Date.now() + nextInterval * 24 * 60 * 60 * 1000 };
  } catch (error: any) {
    console.error("Firestore updateRevisionStatus failed:", error);
    return { success: false, error: error.message };
  }
}

// Temporary title solver
function updatesForSolution(id: string): string {
  // Return standard formatting based on slug
  return id
    .split("-")
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
