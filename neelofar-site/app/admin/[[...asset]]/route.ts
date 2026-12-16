import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { NextRequest } from "next/server";
import { adminHeaders, adminRedirect, editorPath, hasAdminSession } from "../../lib/admin-session";

const assets = path.join(process.cwd(), "app", "admin", "_assets");
const files = new Map([
  ["index.html", { type: "text/html", read: () => readFile(path.join(assets, "index.html")) }],
  ["config.yml", { type: "application/yaml", read: () => readFile(path.join(assets, "config.yml")) }],
  ["bootstrap.js", { type: "text/javascript", read: () => readFile(path.join(assets, "bootstrap.js")) }],
  ["editor.js", { type: "text/javascript", read: () => readFile(path.join(assets, "editor.js")) }],
  ["paste.js", { type: "text/javascript", read: () => readFile(path.join(assets, "paste.js")) }],
]);

const messages = new Map([
  ["invalid", "ایمیل یا رمز عبور درست نیست."],
  ["limited", "تلاش‌های زیادی انجام شده است. لطفاً بعداً دوباره کوشش کنید."],
  ["unavailable", "ورود به پنل هنوز پیکربندی نشده است."],
]);

export async function GET(request: NextRequest, context: RouteContext<"/admin/[[...asset]]">) {
  const { asset = [] } = await context.params;
  if (!hasAdminSession(request)) {
    if (asset.length) return adminRedirect("/admin");
    const message = messages.get(request.nextUrl.searchParams.get("error") ?? "");
    const login = await readFile(path.join(assets, "login.html"), "utf8");
    const nonce = randomBytes(16).toString("base64");
    const body = login
      .replace("LOGIN_SCRIPT_NONCE", nonce)
      .replace("<!-- LOGIN_ERROR -->", message ? `<p role="alert">${message}</p>` : "");
    return new Response(body, {
      headers: {
        ...adminHeaders,
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`,
      },
    });
  }

  if (!asset.length) return adminRedirect(editorPath);
  const file = files.get(asset.join("/"));
  if (!file) return new Response(null, { status: 404, headers: adminHeaders });
  return new Response(new Uint8Array(await file.read()), {
    headers: { ...adminHeaders, "Content-Type": `${file.type}; charset=utf-8` },
  });
}
