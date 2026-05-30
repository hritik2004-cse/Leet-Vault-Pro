"use client";

import React from "react";
import { Toaster } from "sonner";
import { useVaultStore } from "@/store/useVaultStore";

export function SonnerProvider({ children }: { children: React.ReactNode }) {
  const theme = useVaultStore((state) => state.theme);

  return (
    <>
      {children}
      <Toaster
        position="top-right"
        richColors
        closeButton
        theme={theme === "system" ? "dark" : theme}
        toastOptions={{
          style: {
            background: "rgba(15, 15, 25, 0.9)",
            backdropFilter: "blur(12px)",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            color: "#f8fafc",
          },
        }}
      />
    </>
  );
}
