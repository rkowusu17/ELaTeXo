"use client";

import React from "react";
import FadeIn from "../ui/FadeIn";
import Card from "../ui/Card";
import { Scan, Files, PenTool, Terminal, Zap, Download } from "lucide-react";

const features = [
  {
    icon: Scan,
    title: "State-of-the-Art Accuracy",
    desc: "Our custom Texo model recognizes complex matrices, fractions, integral bounds, and custom Greek characters flawlessly.",
  },
  {
    icon: Files,
    title: "Multi-page PDF Processing",
    desc: "Upload whole research papers. ELaTeXo parses prose and equations concurrently, returning a compilation-ready document.",
  },
  {
    icon: PenTool,
    title: "Handwriting OCR Support",
    desc: "Perfect for students. Snap a photo of a whiteboard or tablet notes to immediately generate clean code snippets.",
  },
  {
    icon: Terminal,
    title: "100% Client-Side Ready",
    desc: "Privacy and speed. Your documents are scanned without cloud API leaks or telemetry pipelines.",
  },
  {
    icon: Zap,
    title: "Sub-second Inference",
    desc: "Optimized model architectures enable GPU-accelerated local execution in under 200 milliseconds.",
  },
  {
    icon: Download,
    title: "Structured LaTeX Export",
    desc: "Export instantly as formatted `.tex` documents with all package requirements auto-injected.",
  },
];

export default function FeaturesSection() {
  return (
    <section id="features" className="py-20 md:py-28 relative bg-[#050505] overflow-hidden">
      <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-[#00E38C]/5 rounded-full blur-[140px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 relative z-10 text-center">
        {/* Header */}
        <FadeIn className="flex flex-col items-center mb-16" y={16}>
          <span className="section-label mb-3">Core Capabilities</span>
          <h2 className="section-heading mb-4 max-w-[700px]">
            Designed for Academic Research &amp; High-Speed Development
          </h2>
          <p className="section-subtext text-center">
            Powerful OCR logic wrapped in a lightweight, premium interface designed to integrate with your LaTeX workflow.
          </p>
        </FadeIn>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-left">
          {features.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <FadeIn key={idx} delay={idx * 0.08} y={20}>
                <Card className="h-full flex flex-col justify-start group hover:scale-[1.02] hover:-translate-y-1 transition-transform duration-300">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-[#00E38C]/5 to-transparent rounded-tr-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                  <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-[#00E38C] mb-6 group-hover:bg-[#00E38C]/10 group-hover:border-[#00E38C]/30 transition-colors">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2 group-hover:text-[#00E38C] transition-colors">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-white/50 leading-relaxed">{feature.desc}</p>
                </Card>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}
