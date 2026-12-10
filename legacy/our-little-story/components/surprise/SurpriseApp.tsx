"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { KeepsakeConstellation } from "@/legacy/our-little-story/components/surprise/KeepsakeConstellation";
import type { KEEPSAKES, PAGE_COPY } from "@/legacy/our-little-story/lib/surpriseContent";

export function SurpriseApp({
  children,
  letter,
  keepsakes,
  copy,
}: {
  children: ReactNode;
  letter: ReactNode;
  keepsakes: typeof KEEPSAKES;
  copy: typeof PAGE_COPY;
}) {
  const [letterRevealed, setLetterRevealed] = useState(false);

  useEffect(() => {
    if (!letterRevealed) {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      const letter = document.querySelector<HTMLElement>("#love-letter");
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      letter?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [letterRevealed]);

  function revealLetter() {
    setLetterRevealed(true);
  }

  return (
    <main className="surprise-app">
      {children}
      <KeepsakeConstellation keepsakes={keepsakes} copy={copy} onRevealLetter={revealLetter} />
      {letterRevealed ? letter : null}
    </main>
  );
}
