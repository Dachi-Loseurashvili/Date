import Home from "@/legacy/our-little-story/Home";
import { requireArchiveSession } from "@/lib/archive-access";

export default async function ArchivedVersion() {
  await requireArchiveSession("our-little-story");
  return <Home />;
}
