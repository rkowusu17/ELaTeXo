import React from "react";

interface BadgeProps {
  children: React.ReactNode;
  className?: string;
}

export default function Badge({ children, className = "" }: BadgeProps) {
  return (
    <div
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold tracking-wider text-[#00E38C] bg-[#00E38C]/10 border border-[#00E38C]/20 uppercase ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-[#00E38C] animate-pulse" />
      {children}
    </div>
  );
}
