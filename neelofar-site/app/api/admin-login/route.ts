import type { NextRequest } from "next/server";
import { adminJson, adminRedirect, checkCredentials, readAdminBody, sameOrigin, startAdminSession } from "../../lib/admin-session";

const windowMs = 15 * 60 * 1000;
const attempts = new Map<string, { until: number; count: number }>();

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return adminJson({ error: "درخواست نامعتبر است." }, 403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/x-www-form-urlencoded") {
    return adminJson({ error: "درخواست نامعتبر است." }, 415);
  }

  // This limits warm instances. Configure Vercel Firewall for a shared limit.
  const ip = request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() || "local";
  const now = Date.now();
  for (const [key, attempt] of attempts) {
    if (attempt.until <= now) attempts.delete(key);
  }
  const attempt = attempts.get(ip) ?? { until: now + windowMs, count: 0 };
  if (attempt.count >= 10 || attempts.size >= 10_000) return adminRedirect("/admin?error=limited");
  attempt.count++;
  attempts.set(ip, attempt);

  const body = await readAdminBody(request, 4096);
  if (body === null) return adminRedirect("/admin?error=invalid");
  const form = new URLSearchParams(body);
  const result = checkCredentials(form.get("email") ?? "", form.get("password") ?? "");
  if (result !== "valid") return adminRedirect(`/admin?error=${result}`);
  attempts.delete(ip);
  return startAdminSession();
}
