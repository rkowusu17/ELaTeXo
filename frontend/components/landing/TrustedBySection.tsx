"use client";

import React from "react";
import FadeIn from "../ui/FadeIn";
import { Award, BookOpen, GraduationCap, Users, Wrench } from "lucide-react";

export default function TrustedBySection() {
  const groups = [
    { name: "Academia", icon: GraduationCap },
    { name: "Universities", icon: BookOpen },
    { name: "Researchers", icon: Award },
    { name: "Engineers", icon: Wrench },
    { name: "Students", icon: Users },
  ];

  return (
    <section className="py-12 border-y border-white/5 bg-bg">
      <div className="max-w-7xl mx-auto px-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-white/35 mb-8">
          Trusted by research-grade users globally
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 md:gap-8">
          {groups.map((group, idx) => {
            const Icon = group.icon;
            return (
              <FadeIn key={idx} delay={idx * 0.08} y={10}>
                <div className="flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-white/5 border border-white/5 hover:border-white/10 hover:bg-white/10 transition-colors cursor-default select-none">
                  <Icon className="w-4 h-4 text-brand" />
                  <span className="text-xs font-medium text-white/70">{group.name}</span>
                </div>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}
