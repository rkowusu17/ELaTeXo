"use client";

import React from "react";
import FadeIn from "../ui/FadeIn";
import { Upload, Scan, Code, Eye, Layers, Settings } from "lucide-react";

const steps = [
  {
    icon: Upload,
    title: "1. Upload File",
    desc: "Drag-and-drop equations as raw images (PNG, JPG, WEBP) or full PDF files.",
    color: "border-[#00E38C]/30 text-[#00E38C]",
  },
  {
    icon: Settings,
    title: "2. Preprocess",
    desc: "Images are deskewed, auto-cropped, and dynamically rescaled to optimize OCR.",
    color: "border-teal-500/30 text-teal-400",
  },
  {
    icon: Layers,
    title: "3. CNN Encoder",
    desc: "The convolutional net encodes dense layout metrics and extracts math glyph coordinates.",
    color: "border-blue-500/30 text-blue-400",
  },
  {
    icon: Scan,
    title: "4. Decoder",
    desc: "An auto-regressive transformer decodes latent features into sequence tokens.",
    color: "border-purple-500/30 text-purple-400",
  },
  {
    icon: Code,
    title: "5. LaTeX Assembly",
    desc: "Mathematical symbols are structured into correct, error-free LaTeX expressions.",
    color: "border-pink-500/30 text-pink-400",
  },
  {
    icon: Eye,
    title: "6. Render Preview",
    desc: "KaTeX renders the math layout in real-time, side-by-side with your code editor.",
    color: "border-yellow-500/30 text-yellow-400",
  },
];

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-20 md:py-28 relative overflow-hidden bg-[#070707]">
      <div className="absolute inset-0 grid-overlay opacity-20 pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 relative z-10 text-center">
        {/* Header */}
        <FadeIn className="flex flex-col items-center mb-16" y={16}>
          <span className="section-label mb-3">The Engine Pipeline</span>
          <h2 className="section-heading mb-4 max-w-[700px]">
            From Pixel Array to LaTeX Document
          </h2>
          <p className="section-subtext text-center">
            How ELaTeXo dynamically decodes mathematics behind the scenes in milliseconds.
          </p>
        </FadeIn>

        {/* Steps */}
        <div className="relative">
          {/* Connecting line desktop */}
          <div className="hidden lg:block absolute top-[60px] left-8 right-8 h-0.5 bg-gradient-to-r from-[#00E38C]/20 via-[#06B6D4]/20 to-purple-500/20 -z-10" />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-6">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <FadeIn key={idx} delay={idx * 0.1} y={15}>
                  <div className="flex flex-col items-center text-center group">
                    <div
                      className={`w-16 h-16 rounded-2xl bg-[#0a0a0a] border flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-all duration-300 ${step.color}`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-bold text-white mb-2 group-hover:text-[#00E38C] transition-colors">
                      {step.title}
                    </h3>
                    <p className="text-xs text-white/45 leading-relaxed max-w-[200px]">{step.desc}</p>
                  </div>
                </FadeIn>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
