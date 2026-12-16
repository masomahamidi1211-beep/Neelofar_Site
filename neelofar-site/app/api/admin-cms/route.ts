import type { NextRequest } from "next/server";
import { adminHeaders, adminJson, hasAdminSession, readAdminBody, sameOrigin } from "../../lib/admin-session";
import { CmsError, cmsGithubToken, readCmsImage, runCmsAction } from "../../lib/admin-github";

export async function GET(request: NextRequest) {
  if (!hasAdminSession(request)) return adminJson({ error: "دوباره وارد پنل شوید." }, 401);
  const name = request.nextUrl.searchParams.get("image");
  if (!name) return adminJson({ error: "نام تصویر لازم است." }, 400);
  try {
    const image = await readCmsImage(cmsGithubToken(), name);
    return new Response(image.bytes, { headers: { ...adminHeaders, "Content-Type": image.type } });
  } catch (error) {
    if (error instanceof CmsError) return adminJson({ error: error.message, code: error.code }, error.status);
    return adminJson({ error: "ارتباط با گیت‌هاب برقرار نشد." }, 502);
  }
}

export async function POST(request: NextRequest) {
  if (!hasAdminSession(request)) return adminJson({ error: "دوباره وارد پنل شوید." }, 401);
  if (!sameOrigin(request)) return adminJson({ error: "درخواست نامعتبر است." }, 403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return adminJson({ error: "درخواست نامعتبر است." }, 415);
  }
  const body = await readAdminBody(request, 4_200_000);
  if (body === null) return adminJson({ error: "درخواست بیش از حد بزرگ یا نامعتبر است." }, 413);
  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return adminJson({ error: "درخواست نامعتبر است." }, 400);
  }
  try {
    return adminJson(await runCmsAction(cmsGithubToken(), payload));
  } catch (error) {
    if (error instanceof CmsError) return adminJson({ error: error.message, code: error.code }, error.status);
    return adminJson({ error: "ارتباط با گیت‌هاب برقرار نشد." }, 502);
  }
}
