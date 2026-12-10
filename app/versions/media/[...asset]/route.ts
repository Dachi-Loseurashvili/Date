import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import parseRange from "range-parser";
import { hasArchiveSession } from "@/lib/archive-access";

const mediaDirectory = path.join(process.cwd(), "archive-media");
const mediaTypes: Readonly<Record<string, string>> = {
  ".jpg": "image/jpeg",
  ".mp3": "audio/mpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

type ByteRange = { start: number; end: number };

function streamFile(filename: string, range?: ByteRange) {
  const file = createReadStream(filename, range);
  const reader = file.iterator();
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await reader.next();
      if (done) controller.close();
      else controller.enqueue(value);
    },
    cancel() {
      file.destroy();
    },
  });
}

async function serveMedia(
  request: Request,
  { params }: { params: Promise<{ asset: string[] }> },
) {
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });
  if (!(await hasArchiveSession())) return new Response(null, { status: 401, headers });

  const { asset } = await params;
  if (asset.some((segment) => !/^[\w-]+(?:\.[\w-]+)*$/.test(segment))) {
    return new Response(null, { status: 404, headers });
  }

  const filename = path.join(mediaDirectory, ...asset);
  const type = mediaTypes[path.extname(filename)];
  if (!type) return new Response(null, { status: 404, headers });

  const file = await stat(filename).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return null;
    throw error;
  });
  if (!file?.isFile()) return new Response(null, { status: 404, headers });

  headers.set("Content-Type", type);
  headers.set("Accept-Ranges", "bytes");
  const rangeHeader = request.headers.get("range");
  const parsedRange = rangeHeader?.startsWith("bytes=")
    ? parseRange(file.size, rangeHeader, { combine: true })
    : null;
  if (parsedRange === -1) {
    headers.set("Content-Range", `bytes */${file.size}`);
    return new Response(null, { status: 416, headers });
  }

  const range =
    Array.isArray(parsedRange) && parsedRange.type === "bytes" && parsedRange.length === 1
      ? parsedRange[0]
      : undefined;
  if (range) headers.set("Content-Range", `bytes ${range.start}-${range.end}/${file.size}`);
  headers.set("Content-Length", String(range ? range.end - range.start + 1 : file.size));

  const body = request.method === "HEAD" ? null : streamFile(filename, range);
  return new Response(body, { status: range ? 206 : 200, headers });
}

export { serveMedia as GET, serveMedia as HEAD };
