import { startArchiveSession } from "@/lib/archive-access";

export async function POST(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };

  // The browser form submits JSON. Reject cross-site form submissions before parsing.
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return new Response(null, { status: 403, headers });
  }
  if (request.headers.get("content-type") !== "application/json") {
    return new Response(null, { status: 415, headers });
  }

  const body: unknown = await request.json().catch(() => null);
  if (
    !body || typeof body !== "object" ||
    !("password" in body) || typeof body.password !== "string"
  ) {
    return new Response(null, { status: 400, headers });
  }

  const result = await startArchiveSession(body.password);
  const status = result === "ok" ? 204 : result === "incorrect" ? 401 : 503;
  return new Response(null, { status, headers });
}
