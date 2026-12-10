import Home from "@/legacy/flowers/Home";
import { DATE_OPTIONS, FLOWERS_COPY, FATE_WHEEL_OPTIONS } from "@/legacy/flowers/lib/content";
import { requireArchiveSession } from "@/lib/archive-access";

export default async function ArchivedVersion() {
  await requireArchiveSession("flowers");
  return <Home copy={FLOWERS_COPY} dateOptions={DATE_OPTIONS} fateOptions={FATE_WHEEL_OPTIONS} />;
}
