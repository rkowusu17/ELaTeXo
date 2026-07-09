"use client";

import React, { useMemo } from "react";
import { Eye, Download, Info, AlertCircle } from "lucide-react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { downloadTextFile, extractDocumentBody } from "../../lib/utils";

interface PreviewPanelProps {
  latex: string;
}

export default function PreviewPanel({ latex }: PreviewPanelProps) {
  
  // Extract and process mathematical chunks for live KaTeX layout
  const renderedContent = useMemo(() => {
    if (!latex) return "";

    try {
      // Clean comments and find equations
      const body = extractDocumentBody(latex);
      
      // Match inline math \( ... \) and display math \[ ... \]
      // For simple previewing, we can parse sections, or look for LaTeX environments.
      // If we find an environment block, let's render it directly with KaTeX.
      let html = "";
      
      // Look for align, align*, equation, math equations, or render block verbatim
      if (body.includes("\\[") || body.includes("\\begin{align*}") || body.includes("\\begin{equation}")) {
        // Parse math chunks
        const displayMathRegex = /\\\[([\s\S]*?)\\\]/g;
        const alignRegex = /\\begin\{align\*?\}[\s\S]*?\\end\{align\*?\}/g;
        
        let match;
        const matches: string[] = [];
        
        // Find match segments
        const searchBody = body.replace(/%[\s\S]*?\n/g, ""); // strip comments
        
        // Display equation check
        const mathBlocks = searchBody.match(/\\\[([\s\S]*?)\\\]|\\begin\{align\*?\}[\s\S]*?\\end\{align\*?\}/g);
        
        if (mathBlocks && mathBlocks.length > 0) {
          mathBlocks.forEach((block) => {
            let formula = block;
            if (block.startsWith("\\[")) {
              formula = block.substring(2, block.length - 2);
            }
            try {
              const parsed = katex.renderToString(formula.trim(), {
                displayMode: true,
                throwOnError: false,
              });
              matches.push(`<div class="math-block py-4 overflow-x-auto">${parsed}</div>`);
            } catch (err) {
              matches.push(`<div class="text-red-400 text-xs py-2">KaTeX rendering error</div>`);
            }
          });
          html = matches.join("");
        } else {
          // Render plain lines
          html = `<p class="text-xs text-white/55">${body.replace(/\n/g, "<br/>")}</p>`;
        }
      } else {
        // Fallback: render the entire stripped text as a block
        const cleanFormula = body
          .replace(/%[\s\S]*?\n/g, "")
          .replace(/\\documentclass\{article\}|\\usepackage\{[\s\S]*?\}|\\begin\{document\}|\\end\{document\}/g, "")
          .trim();
        
        if (cleanFormula) {
          html = katex.renderToString(cleanFormula, {
            displayMode: true,
            throwOnError: false,
          });
        }
      }

      return html;
    } catch (e) {
      return `<span class="text-red-400 text-xs">Error parsing LaTeX document format</span>`;
    }
  }, [latex]);

  const handleDownload = () => {
    if (!latex) return;
    downloadTextFile(latex, "latex_document.tex");
  };

  return (
    <div className="flex flex-col h-full bg-[#0a0a0a] border-l border-white/5 p-5 justify-between select-none overflow-y-auto">
      
      {/* Top Details & Render Block */}
      <div className="space-y-6 flex-1 flex flex-col">
        <div>
          <h2 className="text-sm font-bold text-white mb-1 uppercase tracking-wider flex items-center gap-2">
            <Eye className="w-4 h-4 text-yellow-400 animate-pulse" />
            KaTeX Live Render
          </h2>
          <p className="text-xs text-white/40">
            Real-time visual preview of compiled LaTeX output.
          </p>
        </div>

        {/* Live Canvas */}
        <div className="flex-1 bg-[#050505] rounded-xl border border-white/5 p-5 min-h-[220px] flex items-center justify-center overflow-x-auto relative">
          {!latex ? (
            <div className="text-center text-white/35 flex flex-col items-center">
              <Info className="w-8 h-8 mb-2" />
              <span className="text-xs leading-relaxed max-w-[200px]">
                No document content to display. Process a file or edit LaTeX code.
              </span>
            </div>
          ) : renderedContent ? (
            <div 
              className="text-white text-base tracking-wide max-w-full"
              dangerouslySetInnerHTML={{ __html: renderedContent }}
            />
          ) : (
            <div className="text-xs text-white/40 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-yellow-500" />
              Prose-only layout detected.
            </div>
          )}
        </div>
      </div>

      {/* Export Options footer */}
      {latex && (
        <div className="pt-6 border-t border-white/5 mt-6">
          <button
            onClick={handleDownload}
            className="w-full btn-secondary text-xs py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 border-[#00E38C]/20 hover:border-[#00E38C]/40 text-[#00E38C]"
          >
            <Download className="w-4 h-4" />
            Download Source (.tex)
          </button>
        </div>
      )}

    </div>
  );
}
