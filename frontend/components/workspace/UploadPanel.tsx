"use client";

import React, { useRef, useState } from "react";
import {
  Upload,
  FileText,
  ImageIcon,
  CheckCircle,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { formatFileSize, getFileTypeLabel } from "../../lib/utils";

interface UploadPanelProps {
  file: File | null;
  processing: boolean;
  progress: number;
  onFileSelect: (file: File) => void;
  onClear: () => void;
  onSubmit: () => void;
  history: Array<{ name: string; timestamp: string }>;
  onHistorySelect?: (index: number) => void;
}

export default function UploadPanel({
  file,
  processing,
  progress,
  onFileSelect,
  onClear,
  onSubmit,
  history,
}: UploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  /* ── Native input change ── */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (picked) onFileSelect(picked);
    e.target.value = ""; // allow re-selecting same file
  };

  /* ── Native drag events ── */
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(true);
  };
  const handleDragLeave = () => setDragging(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) onFileSelect(dropped);
  };

  return (
    <div className="flex flex-col h-full bg-[#0a0a0a] border-r border-white/5 p-5 justify-between overflow-y-auto">

      {/* Hidden native file input */}
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.webp"
        className="hidden"
        onChange={handleChange}
      />

      {/* Top section */}
      <div className="space-y-5">
        {/* Title */}
        <div>
          <h2 className="text-sm font-bold text-white mb-1 uppercase tracking-wider flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#00E38C]" />
            OCR Engine
          </h2>
          <p className="text-xs text-white/40 leading-relaxed">
            Upload a PDF or image to decode LaTeX layout.
          </p>
        </div>

        {/* Drop zone — shown when no file selected */}
        {!file && (
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200 ${
              dragging
                ? "border-[#00E38C] bg-[#00E38C]/5"
                : "border-white/10 hover:border-[#00E38C]/40 hover:bg-white/[0.03]"
            }`}
          >
            <Upload className="w-7 h-7 text-white/25 mx-auto mb-3" />
            <p className="text-sm font-semibold text-white/70 mb-1">
              {dragging ? "Drop to upload" : "Click or drag a file"}
            </p>
            <p className="text-[11px] text-white/35">PDF · PNG · JPG · WEBP</p>
          </div>
        )}

        {/* File selected card */}
        {file && (
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-4">
            {/* File info row */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#00E38C]/10 border border-[#00E38C]/20 flex items-center justify-center text-[#00E38C] flex-shrink-0">
                {file.type === "application/pdf" ? (
                  <FileText className="w-4 h-4" />
                ) : (
                  <ImageIcon className="w-4 h-4" />
                )}
              </div>
              <div className="flex-1 min-w-0 text-left">
                <p className="text-xs font-semibold text-white truncate">{file.name}</p>
                <p className="text-[10px] text-white/40 font-mono">
                  {getFileTypeLabel(file)} · {formatFileSize(file.size)}
                </p>
              </div>
              {!processing && (
                <button
                  onClick={onClear}
                  className="text-white/30 hover:text-red-400 transition-colors p-1 flex-shrink-0"
                  title="Remove"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Progress bar */}
            {processing && (
              <div className="space-y-1.5">
                <div className="w-full bg-white/5 h-1 rounded-full overflow-hidden">
                  <div
                    className="bg-[#00E38C] h-full rounded-full transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-white/40">
                  <span className="flex items-center gap-1">
                    <RefreshCw className="w-3 h-3 animate-spin text-[#00E38C]" />
                    Processing…
                  </span>
                  <span className="font-mono text-[#00E38C]">{progress}%</span>
                </div>
              </div>
            )}

            {/* Run button */}
            {!processing && (
              <button
                onClick={onSubmit}
                className="w-full btn-primary text-xs justify-center py-2.5 font-bold"
              >
                Run OCR Model
              </button>
            )}
          </div>
        )}
      </div>

      {/* Upload history */}
      <div className="pt-5 border-t border-white/5 mt-5">
        <p className="text-[10px] font-bold uppercase tracking-wider text-white/30 mb-3">
          History
        </p>
        {history.length === 0 ? (
          <p className="text-[10px] text-white/25 text-center py-4">No uploads yet.</p>
        ) : (
          <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
            {history.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 p-2 rounded-lg bg-white/[0.03] border border-white/5 truncate"
              >
                <CheckCircle className="w-3 h-3 text-[#00E38C] flex-shrink-0" />
                <span className="truncate flex-1 text-[10px] text-white/50 font-mono">{item.name}</span>
                <span className="text-[9px] text-white/25 flex-shrink-0">{item.timestamp}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
