"use client";

import React from "react";
import Editor, { Monaco } from "@monaco-editor/react";

interface MonacoEditorProps {
  code: string;
  onChange: (value: string | undefined) => void;
  language: string;
  readOnly?: boolean;
}

export function MonacoEditor({ code, onChange, language, readOnly = false }: MonacoEditorProps) {
  // Map standard language titles to Monaco Editor tags
  const getMonacoLanguage = (lang: string) => {
    const l = lang.toLowerCase();
    if (l.includes("typescript") || l === "ts") return "typescript";
    if (l.includes("javascript") || l === "js") return "javascript";
    if (l.includes("python") || l === "py") return "python";
    if (l.includes("java")) return "java";
    if (l.includes("c++") || l === "cpp") return "cpp";
    if (l.includes("c#") || l === "csharp") return "csharp";
    if (l.includes("go")) return "go";
    if (l.includes("rust")) return "rust";
    return "javascript";
  };

  const handleEditorDidMount = (editor: any, monaco: Monaco) => {
    // Configure Monaco configurations
    monaco.editor.defineTheme("leetcode-dark", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "comment", foreground: "6a737d", fontStyle: "italic" },
        { token: "keyword", foreground: "f97583" },
        { token: "string", foreground: "9ecbff" },
        { token: "number", foreground: "79b8ff" },
        { token: "type", foreground: "b392f0" },
        { token: "class", foreground: "e1e4e8" },
        { token: "function", foreground: "b392f0" }
      ],
      colors: {
        "editor.background": "#0a0a10", // match premium glass dashboard bg
        "editor.lineHighlightBackground": "#161622",
        "editorLineNumber.foreground": "#4b5563",
        "editorLineNumber.activeForeground": "#818cf8",
        "editor.selectionBackground": "#2d3748",
      }
    });
    
    monaco.editor.setTheme("leetcode-dark");
  };

  return (
    <div className="w-full h-full min-h-[350px] rounded-lg overflow-hidden border border-white/5 bg-[#0a0a10]">
      <Editor
        height="100%"
        width="100%"
        language={getMonacoLanguage(language)}
        value={code}
        onChange={onChange}
        onMount={handleEditorDidMount}
        options={{
          readOnly,
          minimap: { enabled: false },
          fontSize: 13,
          lineNumbers: "on",
          scrollBeyondLastLine: false,
          automaticLayout: true,
          wordWrap: "on",
          tabSize: 4,
          cursorBlinking: "smooth",
          cursorSmoothCaretAnimation: "on",
          padding: { top: 12, bottom: 12 },
          fontFamily: "Geist Mono, Courier New, monospace"
        }}
        loading={
          <div className="w-full h-full flex items-center justify-center bg-[#0a0a10] text-slate-500 text-xs font-semibold uppercase tracking-wider gap-2">
            <div className="w-4 h-4 border border-indigo-500 border-t-transparent rounded-full animate-spin" />
            Initializing Monaco Workspace...
          </div>
        }
      />
    </div>
  );
}
