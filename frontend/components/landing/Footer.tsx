"use client";

import React from "react";
import Link from "next/link";
import { MessageSquare, Send } from "lucide-react";

const GithubIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={props.className} style={{ width: props.width || 20, height: props.height || 20 }}>
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

const TwitterIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={props.className} style={{ width: props.width || 20, height: props.height || 20 }}>
    <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" />
  </svg>
);

export default function Footer() {
  return (
    <footer className="bg-bg border-t border-white/5 pt-16 pb-12 relative overflow-hidden">
      
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-12">
          
          {/* Col 1: Brand details */}
          <div className="lg:col-span-2 text-left">
            <Link href="/" className="flex items-center gap-2.5 mb-4 group">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black"
                style={{
                  background: "linear-gradient(135deg, #00E38C 0%, #06B6D4 100%)",
                  color: "#000",
                }}
              >
                EL
              </div>
              <span className="font-bold text-white text-base tracking-tight">
                ELa<span className="text-brand">Te</span>Xo
              </span>
            </Link>
            <p className="text-sm text-white/40 leading-relaxed mb-6 max-w-[280px]">
              High-performance, offline-first mathematical OCR engine powered by the state-of-the-art Texo CNN model.
            </p>
            <div className="flex gap-4 text-white/40">
              <a href="https://github.com" className="hover:text-white transition-colors"><GithubIcon className="w-5 h-5" /></a>
              <a href="https://twitter.com" className="hover:text-white transition-colors"><TwitterIcon className="w-5 h-5" /></a>
              <a href="https://discord.com" className="hover:text-white transition-colors"><MessageSquare className="w-5 h-5" /></a>
            </div>
          </div>

          {/* Col 2: Product */}
          <div className="text-left">
            <h4 className="text-xs font-bold uppercase tracking-widest text-white/80 mb-4">Product</h4>
            <ul className="space-y-3 text-sm text-white/50">
              <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
              <li><a href="#demo" className="hover:text-white transition-colors">Playground</a></li>
              <li><Link href="/workspace" className="hover:text-white transition-colors">Workspace</Link></li>
              {/* <li><a href="https://github.com" className="hover:text-white transition-colors">Pricing (Free)</a></li> */}
            </ul>
          </div>

          {/* Col 3: Developers */}
          <div className="text-left">
            <h4 className="text-xs font-bold uppercase tracking-widest text-white/80 mb-4">Developers</h4>
            <ul className="space-y-3 text-sm text-white/50">
              <li><a href="https://github.com" target="_blank" className="hover:text-white transition-colors">Documentation</a></li>
              <li><a href="https://github.com" target="_blank" className="hover:text-white transition-colors">API Reference</a></li>
              <li><a href="https://github.com" target="_blank" className="hover:text-white transition-colors">GitHub Source</a></li>
              <li><a href="https://github.com" target="_blank" className="hover:text-white transition-colors">Texo Model</a></li>
            </ul>
          </div>

          {/* Col 4: Newsletter */}
          {/* <div className="text-left">
            <h4 className="text-xs font-bold uppercase tracking-widest text-white/80 mb-4">Stay in the Loop</h4>
            <p className="text-sm text-white/40 leading-relaxed mb-4">
              Get updates on new model versions and local features.
            </p>
            <div className="flex gap-2">
              <input 
                type="email" 
                placeholder="Enter email"
                className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-brand/50 w-full"
              />
              <button className="bg-brand text-black font-semibold rounded-xl px-4 py-2 hover:opacity-90 transition-opacity flex items-center justify-center">
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div> */}

        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/5 pt-8 flex flex-col md:flex-row justify-between items-center text-xs text-white/35">
          <p>© {new Date().getFullYear()} ELaTeXo. All rights reserved.</p>
          {/* <div className="flex gap-6 mt-4 md:mt-0">
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
          </div> */}
        </div>

      </div>

    </footer>
  );
}
