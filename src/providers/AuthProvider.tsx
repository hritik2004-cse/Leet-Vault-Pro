"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { auth, isFirebaseConfigured, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { useVaultStore } from "@/store/useVaultStore";
import { doc, getDoc, setDoc } from "firebase/firestore";

const AuthContext = createContext<{ isLoading: boolean }>({ isLoading: true });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const setFirebaseUser = useVaultStore((state) => state.setFirebaseUser);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      // Running in Local Storage Mode: Zustand store provides the default mock user
      setIsLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          // Fetch additional profile data from Firestore
          let userProfile = {
            id: firebaseUser.uid,
            email: firebaseUser.email || "",
            displayName: firebaseUser.displayName || "LeetVault Developer",
            photoURL: firebaseUser.photoURL || "",
            streak: { current: 1, longest: 1, lastActiveDate: "" },
            preferences: { theme: "dark" as const, defaultLanguage: "TypeScript" },
            createdAt: Date.now(),
            updatedAt: Date.now()
          };

          if (db) {
            try {
              const userDocRef = doc(db, "users", firebaseUser.uid);
              const userDoc = await getDoc(userDocRef);
              if (userDoc.exists()) {
                const data = userDoc.data();
                userProfile = {
                  ...userProfile,
                  ...data,
                  // Ensure ID is not overwritten
                  id: firebaseUser.uid
                };
              }
            } catch (dbErr) {
              console.warn("Failed to fetch user profile from Firestore:", dbErr);
            }
          }

          // Daily Streak Calculation & Increment
          const todayStr = new Date().toISOString().split("T")[0];
          const lastActive = userProfile.streak?.lastActiveDate || "";

          if (lastActive !== todayStr) {
            let currentStreak = userProfile.streak?.current || 0;
            let longestStreak = userProfile.streak?.longest || 0;

            if (lastActive) {
              const lastActiveDate = new Date(lastActive);
              const todayDate = new Date(todayStr);
              const diffTime = Math.abs(todayDate.getTime() - lastActiveDate.getTime());
              const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

              if (diffDays === 1) {
                // Logged in yesterday! Increment streak.
                currentStreak += 1;
                longestStreak = Math.max(longestStreak, currentStreak);
              } else {
                // Streak broken. Reset.
                currentStreak = 1;
              }
            } else {
              // Initial login. Start with 1.
              currentStreak = 1;
              longestStreak = Math.max(longestStreak, currentStreak);
            }

            userProfile.streak = {
              current: currentStreak,
              longest: longestStreak,
              lastActiveDate: todayStr
            };

            // Sync updated streak immediately back to Firestore in live mode
            if (db) {
              try {
                const userDocRef = doc(db, "users", firebaseUser.uid);
                await setDoc(userDocRef, userProfile, { merge: true });
              } catch (dbWriteErr) {
                console.warn("Failed to write daily streak updates to Firestore:", dbWriteErr);
              }
            }
          }

          setFirebaseUser(userProfile);
        } else {
          setFirebaseUser(null);
        }
      } catch (err) {
        console.error("Auth sync error:", err);
      } finally {
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, [setFirebaseUser]);

  return (
    <AuthContext.Provider value={{ isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuthContext = () => useContext(AuthContext);
