import type { NextRequest } from "next/server";
import { adminHeaders, adminJson, hasAdminSession, readAdminBody, sameOrigin } from "../../lib/admin-session";
import { CmsError, readCmsImage, runCmsAction } from "../../lib/admin-github";

export async function GET(request: NextRequest) {
  if (!hasAdminSession(request)) return adminJson({ error: "دوباره وارد پنل شوید." }, 401);
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) return adminJson({ error: "دسترسی گیت‌هاب هنوز پیکربندی نشده است." }, 503);
  const name = request.nextUrl.searchParams.get("image");
  if (!name) return adminJson({ error: "نام تصویر لازم است." }, 400);
  try {
    const image = await readCmsImage(token, name);
    return new Response(image.bytes, { headers: { ...adminHeaders, "Content-Type": image.type } });
  } catch (error) {
    if (error instanceof CmsError) return adminJson({ error: error.message }, error.status);
    return adminJson({ error: "ارتباط با گیت‌هاب برقرار نشد." }, 502);
  }
}

export async function POST(request: NextRequest) {
  if (!hasAdminSession(request)) return adminJson({ error: "دوباره وارد پنل شوید." }, 401);
  if (!sameOrigin(request)) return adminJson({ error: "درخواست نامعتبر است." }, 403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return adminJson({ error: "درخواست نامعتبر است." }, 415);
  }
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.warn("[admin-cms] GITHUB_TOKEN is missing or blank");
    return adminJson({ error: "دسترسی گیت‌هاب هنوز پیکربندی نشده است." }, 503);
  }
  const body = await readAdminBody(request, 4_200_000);
  if (body === null) return adminJson({ error: "درخواست بیش از حد بزرگ یا نامعتبر است." }, 413);
  try {
    const payload: unknown = JSON.parse(body);
    return adminJson(await runCmsAction(token, payload));
  } catch (error) {
    if (error instanceof SyntaxError) return adminJson({ error: "درخواست نامعتبر است." }, 400);
    if (error instanceof CmsError) return adminJson({ error: error.message }, error.status);
    return adminJson({ error: "ارتباط با گیت‌هاب برقرار نشد." }, 502);
  }
}
