"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function HomeMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!root.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("arrived");
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.06 },
    );
    root.current.querySelectorAll("[data-entrance]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return (
    <main ref={root} className="homepage bg-[#101413] text-[#f7f6ef]">
      {children}
    </main>
  );
}

export function ReplayHand({ children }: { children: ReactNode }) {
  return (
    <button
      type="button"
      data-entrance
      className="tribute-hand mx-auto rounded-full motion-reduce:cursor-default"
      aria-label="Replay the raised middle finger illustration"
      title="Replay animation"
      onClick={(event) => {
        for (const animation of event.currentTarget.getAnimations({ subtree: true })) {
          if (animation instanceof CSSAnimation) {
            animation.currentTime = 0;
            animation.play();
          }
        }
      }}
    >
      {children}
    </button>
  );
}
