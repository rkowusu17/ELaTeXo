"use client";

import React from "react";
import Link from "next/link";
import FadeIn from "../ui/FadeIn";
import { ArrowRight, BookOpen, Sparkles } from "lucide-react";

export default function CTASection() {
  return (
    <section className="py-20 md:py-28 relative overflow-hidden bg-[#050505]">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[350px] bg-gradient-to-b from-[#00E38C]/10 via-[#06B6D4]/5 to-transparent rounded-full blur-[140px] pointer-events-none" />

      <div className="max-w-5xl mx-auto px-6 relative z-10">
        <FadeIn y={20}>
          <div className="rounded-3xl border border-white/5 bg-[#0a0a0a]/80 backdrop-blur-xl p-8 md:p-14 relative overflow-hidden text-center shadow-2xl">
            {/* Decorative math background */}
            <div className="absolute inset-0 select-none pointer-events-none opacity-5 font-mono text-[9px] text-[#00E38C] grid grid-cols-6 gap-4 p-8">
              {Array.from({ length: 24 }).map((_, i) => (
                <span key={i} className="animate-pulse">
                  {"\\int_0^\\infty e^{-x^2} dx = \\frac{\\sqrt{\\pi}}{2}"}
                </span>
              ))}
            </div>

            <div className="relative z-10 flex flex-col items-center">
              <div className="w-12 h-12 rounded-2xl bg-[#00E38C]/10 border border-[#00E38C]/20 flex items-center justify-center text-[#00E38C] mb-6">
                <Sparkles className="w-6 h-6" />
              </div>
              <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-4 tracking-tight">
                Ready to Supercharge Your Workflow?
              </h2>
              <p className="text-base text-white/55 mb-8 max-w-[560px] leading-relaxed">
                Join researchers, mathematicians, and engineers who trust ELaTeXo to convert complex
                expressions instantly. Open source and privacy first.
              </p>
              <div className="flex flex-wrap gap-4 justify-center">
                <Link href="/workspace" className="btn-primary">
                  Try the Engine Now
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Link>
                <a href="https://github.com" target="_blank" rel="noreferrer" className="btn-secondary">
                  <BookOpen className="w-4 h-4 mr-1" />
                  View Documentation
                </a>
              </div>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
