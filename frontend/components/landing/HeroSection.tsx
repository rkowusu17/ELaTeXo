"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Check, Cpu, Eye, FileText, Image as ImageIcon, Sparkles } from "lucide-react";
import Badge from "../ui/Badge";

export default function HeroSection() {
  const scrollToDemo = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    document.getElementById("demo")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative pt-32 pb-20 md:pt-40 md:pb-28 overflow-hidden" id="hero">
      {/* Grid Background Overlay */}
      {/* Badge — CSS fade-in, no JS required */}
      <div className="flex items-center justify-center" style={{ animation: "fade-in-up 0.5s ease-out 0s both" }}>
        <Badge className="mb-6">
          <Sparkles className="w-3.5 h-3.5 mr-1" />
          AI-Powered Mathematical OCR
        </Badge>
      </div>
      <div className="absolute inset-0 grid-overlay z-0 pointer-events-none opacity-50" />

      {/* Glowing radial backgrounds */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-brand/10 rounded-full blur-[120px] -z-10" />
      <div className="absolute top-20 right-1/4 w-[600px] h-[600px] bg-teal/5 rounded-full blur-[140px] -z-10" />

      <div className="max-w-7xl mx-auto px-6 relative z-10"> 

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">

          {/* Left Column: Text & CTAs */}
          <div className="lg:col-span-7 flex flex-col items-start text-left">

            
            {/* Headline */}
            <h1
              className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white mb-6 leading-tight"
              style={{ animation: "fade-in-up 0.55s ease-out 0.08s both" }}
            >
              Convert Mathematical Expressions into{" "}
              <span className="gradient-text">Perfect LaTeX</span>
            </h1>

            {/* Sub-text */}
            <p
              className="text-lg text-white/60 mb-8 max-w-[650px] leading-relaxed"
              style={{ animation: "fade-in-up 0.55s ease-out 0.18s both" }}
            >
              ELaTeXo instantly transforms PDFs, handwritten notes, scanned
              textbooks, and screenshots into clean, compilation-ready LaTeX.
              Powered by the state-of-the-art Texo model with over 20M+
              parameters.
            </p>

            {/* CTAs */}
            <div
              className="flex flex-wrap gap-4 mb-8"
              style={{ animation: "fade-in-up 0.55s ease-out 0.26s both" }}
            >
              <a href="#demo" onClick={scrollToDemo} className="btn-primary">
                Try the Engine
                <ArrowRight className="w-4 h-4 ml-1" />
              </a>
              <Link href="/workspace" className="btn-secondary">
                Open Workspace
                <Sparkles className="w-4 h-4 ml-1" />
              </Link>
            </div>

            {/* Checkmarks */}
            <div
              className="grid grid-cols-2 gap-x-6 gap-y-3 pt-6 border-t border-white/10 w-full max-w-[500px]"
              style={{ animation: "fade-in 0.6s ease-out 0.36s both" }}
            >
              {[
                "Runs fully locally",
                "100% Privacy first",
                "GPU Accelerated speed",
                "Open Source engine",
              ].map((text, idx) => (
                <div key={idx} className="flex items-center gap-2.5 text-sm text-white/80">
                  <div className="shrink-0 w-5 h-5 rounded-full bg-brand/10 border border-brand/20 flex items-center justify-center">
                    <Check className="w-3.5 h-3.5 text-brand" />
                  </div>
                  <span>{text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Floating Dashboard Mockup */}
          <div className="lg:col-span-5 flex justify-center">
            <div
              className="w-full max-w-[460px] animate-float relative"
              style={{ animation: "fade-in-up 0.6s ease-out 0.2s both, float 6s ease-in-out 0.8s infinite" }}
            >
              {/* Outer glow */}
              <div className="absolute -inset-1 bg-linear-to-r from-[#00E38C]/20 to-[#06B6D4]/20 rounded-2xl blur-lg -z-10 opacity-75" />

              <div className="rounded-2xl border border-white/10 bg-[#0a0a0a]/90 backdrop-blur-xl p-5 shadow-2xl relative overflow-hidden">
                {/* Window chrome */}
                <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-4">
                  <div className="flex gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-red-500/80" />
                    <span className="w-3 h-3 rounded-full bg-yellow-500/80" />
                    <span className="w-3 h-3 rounded-full bg-green-500/80" />
                  </div>
                  <span className="text-[11px] text-white/35 font-mono">elatexo_pipeline.json</span>
                </div>

                {/* Pipeline steps */}
                <div className="space-y-4 text-left">

                  {/* Step 1: Input */}
                  <div className="rounded-xl border border-white/5 bg-[#111111]/70 p-3.5">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-[10px] text-[#00E38C] uppercase tracking-wider font-semibold">1. Input Image</span>
                      <ImageIcon className="w-3.5 h-3.5 text-white/40" />
                    </div>
                    <div className="h-14 rounded-lg bg-[#050505] flex items-center justify-center border border-white/5 p-2 select-none">
                      <span className="font-mono text-white/80 text-sm">∫ e^(-x²) dx = √π / 2</span>
                    </div>
                  </div>

                  <div className="flex justify-center -my-2.5">
                    <div className="h-5 w-px border-l border-dashed border-[#00E38C]/40" />
                  </div>

                  {/* Step 2: Processing */}
                  <div className="rounded-xl border border-white/5 bg-[#111111]/70 p-3.5">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-[10px] text-[#06B6D4] uppercase tracking-wider font-semibold">2. OCR Processing</span>
                      <Cpu className="w-3.5 h-3.5 text-[#06B6D4] animate-pulse" />
                    </div>
                    <div className="space-y-1.5 font-mono text-[11px] text-white/50">
                      <div className="flex justify-between">
                        <span>[Texo CNN] Encoding...</span>
                        <span className="text-[#00E38C] font-semibold">OK</span>
                      </div>
                      <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
                        <div className="bg-[#00E38C] h-1.5 w-4/5 animate-pulse rounded-full" />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-center -my-2.5">
                    <div className="h-5 w-px border-l border-dashed border-[#06B6D4]/40" />
                  </div>

                  {/* Step 3: LaTeX output */}
                  <div className="rounded-xl border border-white/5 bg-[#111111]/70 p-3.5">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-[10px] text-purple-400 uppercase tracking-wider font-semibold">3. Generated LaTeX</span>
                      <FileText className="w-3.5 h-3.5 text-purple-400" />
                    </div>
                    <div className="bg-[#050505] p-2.5 rounded-lg border border-white/5 font-mono text-[11px] text-[#00E38C] overflow-x-auto whitespace-nowrap">
                      <code>{"\\int e^{-x^2} \\, dx = \\frac{\\sqrt{\\pi}}{2}"}</code>
                    </div>
                  </div>

                  <div className="flex justify-center -my-2.5">
                    <div className="h-5 w-px border-l border-dashed border-purple-400/40" />
                  </div>

                  {/* Step 4: Render */}
                  <div className="rounded-xl border border-white/5 bg-[#111111]/70 p-3.5">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-[10px] text-yellow-400 uppercase tracking-wider font-semibold">4. Live KaTeX Render</span>
                      <Eye className="w-3.5 h-3.5 text-yellow-400" />
                    </div>
                    <div className="bg-[#050505] p-3 rounded-lg border border-white/5 flex justify-center items-center h-12 text-white">
                      <span className="text-base tracking-wider font-serif">∫ e<sup>-x²</sup> dx = √π / 2</span>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
