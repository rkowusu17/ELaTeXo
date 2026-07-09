"use client";

import React, { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { uploadPDF, uploadImage, type OCRResponse } from "../../lib/api";
import { copyToClipboard, downloadTextFile } from "../../lib/utils";
import FadeIn from "../ui/FadeIn";
import Card from "../ui/Card";
import katex from "katex";
import "katex/dist/katex.min.css";
import {
  Upload,
  FileText,
  Copy,
  Check,
  Download,
  RefreshCw,
  AlertCircle,
  Image as ImageIcon,
  Sparkles,
  FileCheck,
} from "lucide-react";

export default function DemoSection() {
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [ocrResult, setOcrResult] = useState<OCRResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (!acceptedFiles.length) return;
    const selected = acceptedFiles[0];
    setFile(selected);
    setError(null);
    setOcrResult(null);
    setProgress(0);
    setProcessing(true);

    if (selected.type.startsWith("image/")) {
      setPreviewUrl(URL.createObjectURL(selected));
    } else {
      setPreviewUrl(null);
    }

    try {
      const res =
        selected.type === "application/pdf"
          ? await uploadPDF(selected, setProgress)
          : await uploadImage(selected, setProgress);
      setProgress(100);
      setOcrResult(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to process file.");
    } finally {
      setProcessing(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "image/png": [".png"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/webp": [".webp"],
    },
    maxFiles: 1,
    disabled: processing,
  });

  const handleCopy = async () => {
    if (!ocrResult) return;
    if (await copyToClipboard(ocrResult.latex)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    if (ocrResult) downloadTextFile(ocrResult.latex, ocrResult.filename || "output.tex");
  };

  const reset = () => {
    setFile(null);
    setOcrResult(null);
    setError(null);
    setProgress(0);
    setPreviewUrl(null);
  };

  const renderMathHTML = (tex: string) => {
    try {
      const match = tex.match(/\\\[([\s\S]*?)\\\]/);
      const math = match
        ? match[1].trim()
        : tex
            .replace(/\\documentclass\{article\}[\s\S]*?\\begin\{document\}/g, "")
            .replace(/\\end\{document\}/g, "")
            .replace(/%[^\n]*/g, "")
            .trim();
      return katex.renderToString(math, { displayMode: true, throwOnError: false });
    } catch {
      return `<span class="text-red-400">Render error</span>`;
    }
  };

  return (
    <section id="demo" className="py-20 md:py-28 relative overflow-hidden bg-surface">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-brand/5 rounded-full blur-[140px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        {/* Header */}
        <FadeIn className="flex flex-col items-center mb-16 text-center" y={16}>
          <span className="section-label mb-3">Live Playground</span>
          <h2 className="section-heading mb-4 max-w-[700px]">Experience Texo OCR Engine</h2>
          <p className="section-subtext text-center">
            Upload an equation sheet, math PDF or snapshot to verify speed and quality.
          </p>
        </FadeIn>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {/* Upload panel */}
          <FadeIn delay={0.1} y={20}>
            <Card className="flex flex-col border-white/5 bg-[#050505]/60 p-6 min-h-[400px]">
              {!file && (
                <div
                  {...getRootProps()}
                  className={`flex-1 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center p-8 text-center cursor-pointer transition-all duration-300 ${
                    isDragActive
                      ? "border-[#00E38C] bg-[#00E38C]/5"
                      : "border-white/10 hover:border-[#00E38C]/40 hover:bg-white/5"
                  }`}
                >
                  <input {...getInputProps()} />
                  <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/50 mb-6">
                    <Upload className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">Drag &amp; Drop here</h3>
                  <p className="text-sm text-white/45 mb-4 max-w-[320px] leading-relaxed">
                    Supports PDFs, PNG, JPG, or WEBP. Up to 10MB.
                  </p>
                  <span className="px-4 py-2 rounded-xl bg-white/5 text-xs font-semibold text-white/80 border border-white/5">
                    Browse File
                  </span>
                </div>
              )}

              {file && processing && (
                <div className="flex-1 flex flex-col items-center justify-center p-8">
                  <div className="relative w-16 h-16 mb-6">
                    <div className="absolute inset-0 rounded-full border-4 border-white/5" />
                    <div className="absolute inset-0 rounded-full border-4 border-[#00E38C] border-t-transparent animate-spin" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">Processing layout…</h3>
                  <p className="text-sm text-white/45 mb-6">Running model inference on {file.name}</p>
                  <div className="w-full max-w-[280px] bg-white/5 h-2 rounded-full overflow-hidden border border-white/5">
                    <div
                      className="bg-gradient-to-r from-[#00E38C] to-[#06B6D4] h-full transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <span className="text-xs font-mono text-[#00E38C] mt-2 font-semibold">{progress}%</span>
                </div>
              )}

              {file && error && (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500 mb-6">
                    <AlertCircle className="w-7 h-7" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">Inference failed</h3>
                  <p className="text-sm text-red-400/80 mb-6 max-w-[320px] leading-relaxed">{error}</p>
                  <button onClick={reset} className="btn-secondary">
                    <RefreshCw className="w-4 h-4 mr-1" />
                    Try Again
                  </button>
                </div>
              )}

              {file && !processing && !error && ocrResult && (
                <div className="flex-1 flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#00E38C]/10 border border-[#00E38C]/20 flex items-center justify-center text-[#00E38C]">
                        {file.type === "application/pdf" ? (
                          <FileText className="w-5 h-5" />
                        ) : (
                          <ImageIcon className="w-5 h-5" />
                        )}
                      </div>
                      <div className="text-left">
                        <h4 className="text-sm font-bold text-white truncate max-w-[200px]">{file.name}</h4>
                        <span className="text-[11px] text-white/40 uppercase tracking-wider font-semibold">
                          {(file.size / 1024).toFixed(1)} KB
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={reset}
                      className="text-xs font-semibold text-[#00E38C] hover:underline bg-transparent border-none cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="flex-1 flex items-center justify-center bg-[#050505] rounded-xl border border-white/5 p-4 mb-6 min-h-[180px]">
                    {previewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={previewUrl} alt="Source" className="max-h-[160px] object-contain rounded" />
                    ) : (
                      <div className="flex flex-col items-center text-white/35">
                        <FileCheck className="w-10 h-10 mb-2" />
                        <span className="text-xs">PDF Loaded</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-white/50 bg-[#111111]/40 px-3.5 py-2.5 rounded-lg border border-white/5">
                    <Sparkles className="w-3.5 h-3.5 text-[#00E38C]" />
                    <span>
                      Found <strong>{ocrResult.equations_found}</strong> equation blocks.
                    </span>
                  </div>
                </div>
              )}
            </Card>
          </FadeIn>

          {/* Output panel */}
          <FadeIn delay={0.18} y={20}>
            <Card className="flex flex-col border-white/5 bg-[#050505]/60 p-6 min-h-[400px]">
              {!ocrResult && (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-white/35">
                  <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-6">
                    <FileText className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-white/70 mb-2">Result Output</h3>
                  <p className="text-sm leading-relaxed max-w-[280px]">
                    Upload a file to trigger model OCR execution.
                  </p>
                </div>
              )}

              {ocrResult && (
                <div className="flex-1 flex flex-col justify-between h-full">
                  <div className="mb-6 flex-1 flex flex-col">
                    <span className="text-[10px] text-yellow-400 uppercase tracking-wider font-semibold mb-2 text-left">
                      Live KaTeX Preview
                    </span>
                    <div className="flex-1 bg-[#050505] p-6 rounded-xl border border-white/5 flex items-center justify-center overflow-x-auto min-h-[130px]">
                      <div
                        className="text-white text-lg"
                        dangerouslySetInnerHTML={{ __html: renderMathHTML(ocrResult.latex) }}
                      />
                    </div>
                  </div>
                  <div className="mb-6">
                    <span className="text-[10px] text-[#00E38C] uppercase tracking-wider font-semibold block mb-2">
                      Generated LaTeX
                    </span>
                    <div className="bg-[#050505] p-4 rounded-xl border border-white/5 font-mono text-xs text-[#00E38C] overflow-x-auto max-h-[160px] text-left whitespace-pre">
                      <code>{ocrResult.latex}</code>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 border-t border-white/5 pt-6">
                    <button onClick={handleCopy} className="btn-primary flex-1 justify-center gap-2">
                      {copied ? (
                        <>
                          <Check className="w-4 h-4" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          Copy LaTeX
                        </>
                      )}
                    </button>
                    <button onClick={handleDownload} className="btn-secondary flex-1 justify-center gap-2">
                      <Download className="w-4 h-4" />
                      Download .tex
                    </button>
                  </div>
                </div>
              )}
            </Card>
          </FadeIn>
        </div>
      </div>
    </section>
  );
}
