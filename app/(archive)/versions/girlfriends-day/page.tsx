import Home from "@/legacy/girlfriends-day/Home";
import { PlaylistSection } from "@/legacy/girlfriends-day/components/PlaylistSection";
import {
  LOVE_SCRIPT_LINES,
  PASSCODE,
  PUZZLE_IMAGE_SRC,
} from "@/legacy/girlfriends-day/lib/girlfriendDay";
import { requireArchiveSession } from "@/lib/archive-access";

export default async function ArchivedVersion() {
  await requireArchiveSession("girlfriends-day");
  return (
    <Home passcode={PASSCODE} puzzleImage={PUZZLE_IMAGE_SRC} lines={LOVE_SCRIPT_LINES}>
      <PlaylistSection />
    </Home>
  );
}
