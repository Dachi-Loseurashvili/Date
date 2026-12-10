"use client";

import { useCallback, useState } from "react";
import type { ReactNode } from "react";
import { FlowerRain } from "@/legacy/girlfriends-day/components/FlowerRain";
import { LoveScript } from "@/legacy/girlfriends-day/components/LoveScript";
import { PasswordGate } from "@/legacy/girlfriends-day/components/PasswordGate";
import { PicturePuzzle } from "@/legacy/girlfriends-day/components/PicturePuzzle";
import { RomanticBackground } from "@/legacy/girlfriends-day/components/RomanticBackground";

type Stage = "locked" | "flowerTransition" | "puzzle" | "content";

export default function Home({
  passcode,
  puzzleImage,
  lines,
  children,
}: {
  passcode: string;
  puzzleImage: string;
  lines: readonly string[];
  children: ReactNode;
}) {
  const [stage, setStage] = useState<Stage>("locked");

  const handleUnlock = useCallback(() => {
    setStage("flowerTransition");
  }, []);

  const handleFlowerFinish = useCallback(() => {
    setStage("puzzle");
  }, []);

  const handlePuzzleSolved = useCallback(() => {
    setStage("content");
  }, []);

  const contentUnlocked = stage === "content";

  return (
    <main className="girlfriend-page">
      <RomanticBackground />

      {stage === "locked" ? <PasswordGate passcode={passcode} onUnlock={handleUnlock} /> : null}

      {stage === "flowerTransition" ? (
        <FlowerRain onFinish={handleFlowerFinish} />
      ) : null}

      {stage === "puzzle" || stage === "content" ? (
        <div className="girlfriend-content">
          <PicturePuzzle image={puzzleImage} isSolved={contentUnlocked} onSolved={handlePuzzleSolved} />

          {contentUnlocked ? (
            <>
              {children}
              <LoveScript lines={lines} />
            </>
          ) : null}
        </div>
      ) : null}
    </main>
  );
}
