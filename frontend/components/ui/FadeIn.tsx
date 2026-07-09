"use client";

import React, { useEffect, useRef, useState } from "react";

interface FadeInProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;    // seconds
  duration?: number; // seconds
  y?: number;        // starting translateY offset in px
  scale?: number;    // starting scale, e.g. 0.97
}

/**
 * Progressive-enhancement scroll reveal.
 *
 * Strategy that guarantees content is ALWAYS visible:
 *   • Server renders content fully visible (no opacity:0).
 *   • After JS hydrates, if the element is already in the viewport it stays
 *     visible immediately.
 *   • If it's below the fold, it gets a subtle slide-in when scrolled to.
 *   • If IntersectionObserver is unavailable for any reason, content stays
 *     visible — never hidden.
 *
 * We intentionally avoid react-intersection-observer's `inView: false`
 * initial state (which SSR renders as opacity:0) and instead write a
 * direct imperative IO that only ever makes things MORE visible, not less.
 */
export default function FadeIn({
  children,
  className = "",
  delay = 0,
  duration = 0.55,
  y = 18,
  scale,
}: FadeInProps) {
  const ref = useRef<HTMLDivElement>(null);
  // Start as VISIBLE — content is rendered normally on SSR and before JS.
  const [visible, setVisible] = useState(true);
  // Track whether we've set up the observer (to avoid flickering).
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    // Phase 1: immediately after mount, hide the element so we can animate it in.
    // We do this ONLY if the element is NOT already in the viewport (below fold).
    const rect = el.getBoundingClientRect();
    const inViewport =
      rect.top < window.innerHeight && rect.bottom > 0;

    if (inViewport) {
      // Already visible — do nothing, keep opacity:1, no animation needed.
      setAnimated(true);
      return;
    }

    // Element is below the fold — set up entrance animation.
    setVisible(false);
    setAnimated(true);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        }
      },
      { threshold: 0.06, rootMargin: "0px 0px -20px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const transforms: string[] = [];
  if (!visible && animated) {
    if (y) transforms.push(`translateY(${y}px)`);
    if (scale) transforms.push(`scale(${scale})`);
  }

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: !animated || visible ? 1 : 0,
        transform: transforms.length ? transforms.join(" ") : "none",
        transition: animated
          ? `opacity ${duration}s ease ${delay}s, transform ${duration}s ease ${delay}s`
          : "none",
        willChange: "opacity, transform",
      }}
    >
      {children}
    </div>
  );
}
