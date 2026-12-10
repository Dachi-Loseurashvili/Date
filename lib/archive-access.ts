import "server-only";

import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const cookieName = "date_archive_session";
const sessionSeconds = 2 * 60 * 60;
const audience = "past-versions";
const passwordMinLength = 16;
const passwordMaxLength = 256;

function archivePassword() {
  const password = process.env.ARCHIVE_PASSWORD;
  if (
    password &&
    password.length >= passwordMinLength &&
    password.length <= passwordMaxLength &&
    !/^\d+$/.test(password)
  ) {
    return password;
  }
}

function signingKey() {
  const secret = process.env.ARCHIVE_SESSION_SECRET;
  const password = archivePassword();
  if (!password || !secret || !/^[\da-f]{64}$/i.test(secret)) return;

  // Bind sessions to both settings so changing either one invalidates old cookies.
  return createHmac("sha256", Buffer.from(secret, "hex"))
    .update(password)
    .digest();
}

export async function startArchiveSession(password: string) {
  const expected = archivePassword();
  const key = signingKey();
  if (!expected || !key) return "unavailable";
  if (password.length > passwordMaxLength) return "incorrect";

  const supplied = createHash("sha256").update(password).digest();
  const actual = createHash("sha256").update(expected).digest();
  if (!timingSafeEqual(supplied, actual)) return "incorrect";

  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime(`${sessionSeconds}s`)
    .sign(key);

  (await cookies()).set(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/versions",
    maxAge: sessionSeconds,
  });
  return "ok";
}

export async function hasArchiveSession() {
  const key = signingKey();
  const token = (await cookies()).get(cookieName)?.value;
  if (!key || !token) return false;

  try {
    await jwtVerify(token, key, {
      algorithms: ["HS256"],
      audience,
      requiredClaims: ["exp", "iat"],
      maxTokenAge: sessionSeconds,
    });
    return true;
  } catch {
    return false;
  }
}

export async function requireArchiveSession(slug: string) {
  if (!(await hasArchiveSession())) {
    redirect(`/?version=${encodeURIComponent(slug)}`);
  }
}
