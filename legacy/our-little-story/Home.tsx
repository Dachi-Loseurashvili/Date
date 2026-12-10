import { SurpriseApp } from "@/legacy/our-little-story/components/surprise/SurpriseApp";
import { FinalLetter } from "@/legacy/our-little-story/components/surprise/FinalLetter";
import { HeroScene } from "@/legacy/our-little-story/components/surprise/HeroScene";
import { MemoryJourney } from "@/legacy/our-little-story/components/surprise/MemoryJourney";
import { KEEPSAKES, PAGE_COPY } from "@/legacy/our-little-story/lib/surpriseContent";

export default function Home() {
  return (
    <SurpriseApp keepsakes={KEEPSAKES} copy={PAGE_COPY} letter={<FinalLetter />}>
      <HeroScene />
      <MemoryJourney />
    </SurpriseApp>
  );
}
