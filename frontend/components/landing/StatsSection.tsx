"use client";

import React from "react";
import AnimatedCounter from "../ui/AnimatedCounter";
import FadeIn from "../ui/FadeIn";
import { Cpu, Zap, GraduationCap, ShieldAlert } from "lucide-react";

export default function StatsSection() {
  const stats = [
    {
      value: 20,
      suffix: "M+",
      label: "Model Parameters",
      desc: "Deep neural net optimized for complex mathematical structures.",
      icon: Cpu,
    },
    {
      value: 95,
      suffix: "%+",
      label: "OCR Accuracy",
      desc: "Industry-leading parsing rate for handwritten and printed math symbols.",
      icon: Zap,
    },
    {
      value: 100,
      suffix: "%",
      label: "GPU Accelerated",
      desc: "Instant sub-second inference powered by local hardware acceleration.",
      icon: GraduationCap,
    },
    // {
    //   value: 100,
    //   suffix: "% Local",
    //   label: "Runs Offline",
    //   desc: "No cloud dependencies. Your data never leaves your workstation.",
    //   icon: ShieldAlert,
    // },
  ];

  return (
    <section className="py-16 md:py-24 relative overflow-hidden bg-[#070707]">
      <div className="absolute inset-0 grid-overlay opacity-30 pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <FadeIn key={idx} delay={idx * 0.08} y={20}>
                <div className="card-base p-6 h-full flex flex-col justify-between border-white/5 hover:border-brand/30 group">
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/70 group-hover:text-brand transition-colors">
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-4xl md:text-5xl font-extrabold text-white mb-2 tracking-tight tabular-nums">
                      <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                    </h3>
                    <h4 className="text-sm font-semibold text-white/90 mb-1 group-hover:text-brand transition-colors">
                      {stat.label}
                    </h4>
                    <p className="text-xs text-white/45 leading-relaxed">{stat.desc}</p>
                  </div>
                </div>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}
