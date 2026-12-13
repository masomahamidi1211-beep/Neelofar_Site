import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

export const adminHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

export const editorPath = "/admin/index.html#/collections/articles";
const cookieName = "__Host-neelofar-admin";
const sessionSeconds = 8 * 60 * 60;
const cookieOptions = { httpOnly: true, secure: true, sameSite: "lax", path: "/" } as const;

function credentials() {
  const email = process.env.ADMIN_EMAIL?.trim() ?? "";
  const password = process.env.ADMIN_PASSWORD ?? "";
  const secret = process.env.SESSION_SECRET?.trim() ?? "";
  const issues: string[] = [];
  if (!email) issues.push("ADMIN_EMAIL is missing or blank");
  if (!password.trim()) {
    issues.push("ADMIN_PASSWORD is missing or blank");
  } else if (password.length < 16) {
    issues.push("ADMIN_PASSWORD must be at least 16 characters");
  }
  if (!secret) {
    issues.push("SESSION_SECRET is missing or blank");
  } else if (Buffer.byteLength(secret) < 32) {
    issues.push("SESSION_SECRET must be at least 32 bytes");
  }
  return { config: issues.length ? null : { email, password, secret }, issues };
}

type AdminCredentials = NonNullable<ReturnType<typeof credentials>["config"]>;

function equal(a: string, b: string) {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}

export function checkCredentials(email: string, password: string) {
  const { config, issues } = credentials();
  if (!config) {
    console.warn("[admin-login] Invalid server configuration:", issues.join("; "));
    return "unavailable";
  }
  const emailMatches = equal(email, config.email);
  const passwordMatches = equal(password, config.password);
  return emailMatches && passwordMatches ? "valid" : "invalid";
}

function signature(payload: string, config: AdminCredentials) {
  // Credential rotation invalidates existing sessions as well as new logins.
  return createHmac("sha256", config.secret)
    .update(JSON.stringify(["neelofar-admin-v1", config.email, config.password, payload]))
    .digest("base64url");
}

export function hasAdminSession(request: NextRequest) {
  const { config } = credentials();
  const token = request.cookies.get(cookieName)?.value;
  if (!config || !token) return false;
  const match = /^(\d{10})\.([a-zA-Z0-9_-]{22})\.([a-zA-Z0-9_-]{43})$/.exec(token);
  if (!match) return false;
  const [, expiration, nonce, supplied] = match;
  return Number(expiration) > Math.floor(Date.now() / 1000)
    && equal(supplied, signature(`${expiration}.${nonce}`, config));
}

export function adminRedirect(path: string) {
  return new NextResponse(null, { status: 303, headers: { ...adminHeaders, Location: path } });
}

export function startAdminSession() {
  const { config } = credentials();
  if (!config) return adminRedirect("/admin?error=unavailable");
  const expiration = Math.floor(Date.now() / 1000) + sessionSeconds;
  const payload = `${expiration}.${randomBytes(16).toString("base64url")}`;
  const response = adminRedirect(editorPath);
  response.cookies.set(cookieName, `${payload}.${signature(payload, config)}`, {
    ...cookieOptions, maxAge: sessionSeconds,
  });
  return response;
}

export function endAdminSession() {
  const response = adminRedirect("/admin");
  response.cookies.set(cookieName, "", { ...cookieOptions, maxAge: 0 });
  return response;
}

export function sameOrigin(request: NextRequest) {
  return request.headers.get("origin") === request.nextUrl.origin;
}

export function adminJson(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: adminHeaders });
}

export async function readAdminBody(request: Request, limit: number) {
  if (Number(request.headers.get("content-length")) > limit || !request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "";
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return text + decoder.decode();
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}
