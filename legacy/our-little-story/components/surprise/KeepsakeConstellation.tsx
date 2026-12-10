"use client";

import { useState } from "react";
import type { KEEPSAKES, PAGE_COPY } from "@/legacy/our-little-story/lib/surpriseContent";

type KeepsakeConstellationProps = {
  keepsakes: typeof KEEPSAKES;
  copy: typeof PAGE_COPY;
  onRevealLetter: () => void;
};

export function KeepsakeConstellation({
  keepsakes,
  copy,
  onRevealLetter,
}: KeepsakeConstellationProps) {
  const [openedIds, setOpenedIds] = useState<Set<string>>(() => new Set());

  function openKeepsake(id: string) {
    setOpenedIds((current) => {
      const next = new Set(current);
      next.add(id);
      return next;
    });
  }

  const openedCount = openedIds.size;
  const canReveal = openedCount >= keepsakes.length;

  return (
    <section className="keepsake-section" aria-labelledby="keepsake-title">
      <FloatingConstellation />
      <div className="keepsake-shell">
        <header className="section-intro section-intro-night">
          <p className="eyebrow eyebrow-light">{copy.keepsakeEyebrow}</p>
          <h2 id="keepsake-title">{copy.keepsakeTitle}</h2>
          <p>{copy.keepsakeBody}</p>
        </header>

        <div className="keepsake-progress" aria-live="polite">
          <span style={{ width: `${(openedCount / keepsakes.length) * 100}%` }} />
          <p>
            უკვე ნახე: {openedCount} / {keepsakes.length}
          </p>
        </div>

        <div className="keepsake-grid">
          {keepsakes.map((keepsake, index) => {
            const isOpen = openedIds.has(keepsake.id);

            return (
              <button
                aria-expanded={isOpen}
                className={`keepsake-card ${isOpen ? "keepsake-card-open" : ""}`}
                key={keepsake.id}
                onClick={() => openKeepsake(keepsake.id)}
                type="button"
              >
                <span className="keepsake-index">0{index + 1}</span>
                <span className="keepsake-symbol" aria-hidden="true">
                  {keepsake.symbol}
                </span>
                <span className="keepsake-label">{keepsake.label}</span>
                <span className="keepsake-hint">
                  {isOpen ? keepsake.note : keepsake.hint}
                </span>
              </button>
            );
          })}
        </div>

        <div className={`letter-gate ${canReveal ? "letter-gate-ready" : ""}`}>
          <div className="envelope" aria-hidden="true">
            <span className="envelope-flap" />
            <span className="wax-seal">♡</span>
          </div>
          <p>{canReveal ? copy.letterReady : copy.letterLocked}</p>
          <button
            className="letter-button"
            disabled={!canReveal}
            onClick={onRevealLetter}
            type="button"
          >
            {copy.letterButton}
          </button>
        </div>
      </div>
    </section>
  );
}

function FloatingConstellation() {
  return (
    <div className="constellation" aria-hidden="true">
      <span className="constellation-line line-one" />
      <span className="constellation-line line-two" />
      <span className="constellation-star star-one">✦</span>
      <span className="constellation-star star-two">✦</span>
      <span className="constellation-star star-three">✦</span>
      <span className="constellation-star star-four">✦</span>
      <span className="constellation-star star-five">✦</span>
    </div>
  );
}
