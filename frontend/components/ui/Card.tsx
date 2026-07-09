import React from "react";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hoverGlow?: boolean;
}

export default function Card({ children, className = "", hoverGlow = true }: CardProps) {
  return (
    <div
      className={`card-base p-6 overflow-hidden relative group ${
        hoverGlow ? "hover:border-[#00E38C]/35" : ""
      } ${className}`}
    >
      {/* Glow highlight effect */}
      {hoverGlow && (
        <div className="absolute -inset-px bg-gradient-to-r from-[#00E38C]/15 to-[#06B6D4]/15 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-sm -z-10 pointer-events-none" />
      )}
      {children}
    </div>
  );
}
