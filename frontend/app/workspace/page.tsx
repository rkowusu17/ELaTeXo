"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Play, HelpCircle, Code } from "lucide-react";
import UploadPanel from "../../components/workspace/UploadPanel";
import LatexEditor from "../../components/workspace/LatexEditor";
import PreviewPanel from "../../components/workspace/PreviewPanel";
import { uploadPDF, uploadImage, OCRResponse } from "../../lib/api";
import { isSupportedFile, isPDF } from "../../lib/utils";

export default function WorkspacePage() {
  const [file, setFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [latexCode, setLatexCode] = useState<string>("");
  const [history, setHistory] = useState<Array<{ name: string; timestamp: string }>>([]);
  const [activeTab, setActiveTab] = useState<"edit" | "preview">("edit");

  // Handler when file selected (via click-to-browse or drag-and-drop)
  const handleFileSelect = (selectedFile: File) => {
    if (!isSupportedFile(selectedFile)) {
      alert("Unsupported file type. Please upload a PDF, PNG, JPG, or WEBP file.");
      return;
    }
    setFile(selectedFile);
    setProgress(0);
  };

  // Clear current active input
  const handleClear = () => {
    setFile(null);
    setProgress(0);
  };

  // Run the API OCR OCR model pipeline
  const handleSubmit = async () => {
    if (!file) return;
    setProcessing(true);
    setProgress(10);

    try {
      let res: OCRResponse;
      if (isPDF(file)) {
        res = await uploadPDF(file, (pct) => setProgress(pct));
      } else {
        res = await uploadImage(file, (pct) => setProgress(pct));
      }

      setProgress(100);
      setLatexCode(res.latex);
      
      // Update history log
      const log = {
        name: file.name,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setHistory(prev => [log, ...prev]);
    } catch (err: unknown) {
      console.error(err);
      alert(err instanceof Error ? err.message : "Backend OCR parsing error");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="h-screen w-screen bg-[#050505] flex flex-col overflow-hidden text-white font-sans">
      
      {/* Top Header Bar */}
      <header className="h-14 border-b border-white/5 bg-[#0a0a0a] flex items-center justify-between px-6 select-none flex-shrink-0 z-10">
        
        {/* Logo & Navigation */}
        <div className="flex items-center gap-4">
          <Link 
            href="/" 
            className="text-white/40 hover:text-white transition-colors flex items-center gap-1.5 text-xs font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            Home
          </Link>
          <div className="h-4 w-px bg-white/5" />
          <div className="flex items-center gap-2">
            <span className="font-bold text-xs tracking-tight text-white">
              ELaTeXo <span className="text-[#00E38C] font-normal">Workspace</span>
            </span>
          </div>
        </div>

        {/* Shortcuts indicator */}
        <div className="hidden md:flex items-center gap-4 text-[11px] text-white/35 font-mono">
          <div className="flex items-center gap-1.5">
            <span className="px-1.5 py-0.5 rounded bg-white/5 border border-white/5">Drag & Drop</span>
            <span>Upload</span>
          </div>
          <span>·</span>
          <div className="flex items-center gap-1.5">
            <span className="px-1.5 py-0.5 rounded bg-white/5 border border-white/5">Realtime</span>
            <span>Preview</span>
          </div>
        </div>

        {/* Support Link */}
        <div className="flex items-center gap-3">
          <a 
            href="mailto:owusureginald@gmail.com" 
            target="_blank" 
            rel="noreferrer"
            className="text-white/40 hover:text-white transition-colors text-xs font-semibold flex items-center gap-1.5"
          >
            <HelpCircle className="w-4 h-4" />
            Help
          </a>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0 relative overflow-hidden">
        
        {/* Left Side: Upload Sidebar (Always 280px) */}
        <div className="w-full md:w-[280px] shrink-0">
          <UploadPanel
            file={file}
            processing={processing}
            progress={progress}
            onFileSelect={handleFileSelect}
            onClear={handleClear}
            onSubmit={handleSubmit}
            history={history}
          />
        </div>

        {/* Center/Right Panels: Editor and Preview */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0">
          
          {/* Mobile Tab Swapper */}
          <div className="flex md:hidden bg-[#0a0a0a] border-b border-white/5 px-4 py-2 justify-around flex-shrink-0">
            <button
              onClick={() => setActiveTab("edit")}
              className={`text-xs font-bold py-1.5 px-4 rounded-lg flex items-center gap-1.5 ${
                activeTab === "edit" ? "bg-[#00E38C]/10 text-[#00E38C]" : "text-white/50"
              }`}
            >
              <Code className="w-4 h-4" />
              Editor
            </button>
            <button
              onClick={() => setActiveTab("preview")}
              className={`text-xs font-bold py-1.5 px-4 rounded-lg flex items-center gap-1.5 ${
                activeTab === "preview" ? "bg-yellow-500/10 text-yellow-500" : "text-white/50"
              }`}
            >
              <Play className="w-4 h-4" />
              Preview
            </button>
          </div>

          {/* Desktop/Mobile Switch View */}
          <div className={`flex-1 min-h-0 ${activeTab === "edit" ? "flex" : "hidden md:flex"} flex-col`}>
            <LatexEditor value={latexCode} onChange={setLatexCode} />
          </div>

          <div className={`flex-1 min-h-0 ${activeTab === "preview" ? "flex" : "hidden md:flex"} flex-col`}>
            <PreviewPanel latex={latexCode} />
          </div>

        </div>

      </div>

    </div>
  );
}
