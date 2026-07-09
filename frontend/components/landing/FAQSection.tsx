"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import FadeIn from "../ui/FadeIn";
import { Plus, Minus } from "lucide-react";

const faqs = [
  {
    q: "What types of files are supported?",
    a: "ELaTeXo supports high-resolution PDF documents as well as standard images such as PNG, JPG, JPEG, and WEBP. This covers handwritten whiteboards, textbooks, snaps, and screenshots.",
  },
  {
    q: "How accurate is the math OCR engine?",
    a: "Our core Texo neural network delivers 95%+ parser accuracy on general printed mathematics, matrices, tabular arrays, multi-line integrals, and custom Greek mathematical notation.",
  },
  {
    q: "Does this require an internet connection?",
    a: "No. ELaTeXo runs completely locally on your workstation once the container backend is started. Your document payloads, images, and compiled LaTeX never leak to the cloud.",
  },
  {
    q: "How does the Pix2Tex fallback system work?",
    a: "When the primary Texo model encounters highly non-standard glyph patterns or layout configurations, it automatically falls back to an integrated Pix2Tex layer to ensure a valid output.",
  },
  {
    q: "Can I edit the generated LaTeX in real-time?",
    a: "Yes. Our workspace includes a fully featured code editor that renders your edits in a side-by-side KaTeX panel in real-time.",
  },
  {
    q: "Is there a limit on PDF document pages?",
    a: "There are no hardcoded limits on document length. However, processing speed scales with PDF page count due to layout segment analysis.",
  },
];

export default function FAQSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <section id="faq" className="py-20 md:py-28 relative overflow-hidden bg-[#050505]">
      <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-[#00E38C]/5 rounded-full blur-[140px] pointer-events-none" />

      <div className="max-w-4xl mx-auto px-6 relative z-10">
        {/* Header */}
        <FadeIn className="flex flex-col items-center mb-16 text-center" y={16}>
          <span className="section-label mb-3">FAQ</span>
          <h2 className="section-heading mb-4 max-w-[700px]">Frequently Asked Questions</h2>
          <p className="section-subtext">
            Everything you need to know about processing math documents with ELaTeXo.
          </p>
        </FadeIn>

        {/* Accordion list */}
        <div className="space-y-4">
          {faqs.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <FadeIn key={idx} delay={idx * 0.05} y={10}>
                <div
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="card-base p-5 cursor-pointer border-white/5 bg-[#0a0a0a]/60 select-none hover:border-[#00E38C]/25 transition-all duration-300"
                >
                  <div className="flex justify-between items-center">
                    <h3 className="text-base font-bold text-white pr-4">{faq.q}</h3>
                    <div className="flex-shrink-0 w-6 h-6 rounded-lg bg-white/5 flex items-center justify-center text-white/50">
                      {isOpen ? (
                        <Minus className="w-3.5 h-3.5 text-[#00E38C]" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0, marginTop: 0 }}
                        animate={{ height: "auto", opacity: 1, marginTop: 12 }}
                        exit={{ height: 0, opacity: 0, marginTop: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden text-left"
                      >
                        <p className="text-sm text-white/50 leading-relaxed border-t border-white/5 pt-3">
                          {faq.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}
