import { Universe } from "@/components/universe/Universe";
import { requireArchiveSession } from "@/lib/archive-access";
import { FINAL_LETTER } from "@/lib/surpriseContent";
import { chapters, keepsakes, memories } from "@/lib/universe";

export default async function ArchivedVersion() {
  await requireArchiveSession("somewhere-only-us");
  return <Universe chapters={chapters} keepsakes={keepsakes} memories={memories} letter={FINAL_LETTER} />;
}
