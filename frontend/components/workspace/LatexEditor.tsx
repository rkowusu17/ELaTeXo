"use client";

import React from "react";
import Editor from "@monaco-editor/react";
import { FileCode, Copy, Check, Trash } from "lucide-react";
import { copyToClipboard } from "../../lib/utils";

interface LatexEditorProps {
  value: string;
  onChange: (val: string) => void;
}

export default function LatexEditor({ value, onChange }: LatexEditorProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#050505] relative overflow-hidden">
      
      {/* Editor Header Toolbar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#0a0a0a] border-b border-white/5">
        <div className="flex items-center gap-2 text-white/70">
          <FileCode className="w-4 h-4 text-[#00E38C]" />
          <span className="text-xs font-bold font-mono tracking-tight">latex_document.tex</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Copy Button */}
          <button
            onClick={handleCopy}
            disabled={!value}
            className={`p-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 transition-all ${
              copied
                ? "border-[#00E38C]/20 bg-[#00E38C]/10 text-[#00E38C]"
                : "border-white/10 text-white/60 hover:text-white hover:bg-white/5"
            }`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>

          {/* Clear Button */}
          <button
            onClick={() => onChange("")}
            disabled={!value}
            className="p-1.5 rounded-lg border border-white/10 text-white/60 hover:text-red-400 hover:bg-white/5 transition-all"
            title="Clear editor content"
          >
            <Trash className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Editor Space */}
      <div className="flex-1 min-h-[300px]">
        <Editor
          height="100%"
          defaultLanguage="plaintext"
          theme="vs-dark"
          value={value}
          onChange={(val) => onChange(val || "")}
          loading={
            <div className="h-full flex items-center justify-center text-xs text-white/30 font-mono">
              Loading workspace editor...
            </div>
          }
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            lineHeight: 20,
            fontFamily: "Fira Code, JetBrains Mono, monospace",
            wordWrap: "on",
            lineNumbers: "on",
            scrollbar: {
              verticalScrollbarSize: 6,
              horizontalScrollbarSize: 6,
            },
            padding: { top: 12 },
            cursorBlinking: "smooth",
            cursorSmoothCaretAnimation: "on",
          }}
        />
      </div>

    </div>
  );
}
