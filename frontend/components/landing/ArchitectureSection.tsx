"use client";

import React from "react";
import FadeIn from "../ui/FadeIn";
import Card from "../ui/Card";
import {
  Laptop,
  Server,
  Cpu,
  RefreshCw,
  FileCode,
  Download,
  ArrowRight,
  ArrowDown,
} from "lucide-react";

const nodes = [
  {
    title: "1. Frontend (Next.js)",
    desc: "Interactive UI handles file uploading, workspace editing, and instant KaTeX rendering.",
    icon: Laptop,
    badge: "TypeScript / React",
    glow: "hover:border-[#00E38C]/30",
  },
  {
    title: "2. Backend (FastAPI)",
    desc: "API gateway handles PDF routing, job IDs, text extracting, and concurrent pipeline tasks.",
    icon: Server,
    badge: "Python Async",
    glow: "hover:border-teal-500/30",
  },
  {
    title: "3. Texo Model",
    desc: "CNN model trained on 20M+ parameters parses high-resolution equation segments directly.",
    icon: Cpu,
    badge: "ONNX / PyTorch",
    glow: "hover:border-blue-500/30",
  },
  {
    title: "4. Pix2Tex Fallback",
    desc: "Intelligent fallback processes complex multiline environments if parsing scores drop.",
    icon: RefreshCw,
    badge: "Fallback Logic",
    glow: "hover:border-purple-500/30",
  },
  {
    title: "5. LaTeX Assembly",
    desc: "Gathers prose line streams and formatted LaTeX output into a structured article document.",
    icon: FileCode,
    badge: "Compiler Assembler",
    glow: "hover:border-pink-500/30",
  },
  {
    title: "6. Raw Tex Download",
    desc: "Creates a Blob payload allowing direct one-click downloading of compilation files.",
    icon: Download,
    badge: "LaTeX Export",
    glow: "hover:border-yellow-500/30",
  },
];

export default function ArchitectureSection() {
  return (
    <section id="architecture" className="py-20 md:py-28 relative overflow-hidden bg-[#050505]">
      <div className="absolute top-1/3 left-1/4 w-[600px] h-[600px] bg-[#06B6D4]/5 rounded-full blur-[140px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 relative z-10 text-center">
        {/* Header */}
        <FadeIn className="flex flex-col items-center mb-16" y={16}>
          <span className="section-label mb-3">System Design</span>
          <h2 className="section-heading mb-4 max-w-[700px]">Decentralized Hybrid Architecture</h2>
          <p className="section-subtext text-center">
            How the client UI connects to the FastAPI OCR container to deliver state-of-the-art results.
          </p>
        </FadeIn>

        {/* Node Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 items-stretch relative">
          {nodes.map((node, idx) => {
            const Icon = node.icon;
            return (
              <FadeIn key={idx} delay={idx * 0.08} scale={0.97} y={0}>
                <div className="flex flex-col h-full relative">
                  <Card className={`h-full flex flex-col justify-between border-white/5 bg-[#0a0a0a]/80 backdrop-blur-md p-6 ${node.glow}`}>
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/80">
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#00E38C] bg-[#00E38C]/10 px-2 py-0.5 rounded-full">
                          {node.badge}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-white mb-2 text-left">{node.title}</h3>
                      <p className="text-sm text-white/50 leading-relaxed text-left">{node.desc}</p>
                    </div>
                  </Card>

                  {idx < 5 && (
                    <div className="absolute lg:flex hidden items-center justify-center -right-5 top-1/2 -translate-y-1/2 z-20 pointer-events-none">
                      {(idx + 1) % 3 !== 0 ? (
                        <ArrowRight className="w-5 h-5 animate-pulse text-[#00E38C]/40" />
                      ) : (
                        <ArrowDown className="w-5 h-5 translate-x-[-10px] translate-y-[80px] text-[#06B6D4]/40 animate-bounce" />
                      )}
                    </div>
                  )}
                </div>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}
