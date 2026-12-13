import type { NextRequest } from "next/server";
import { adminJson, endAdminSession, sameOrigin } from "../../lib/admin-session";

export function POST(request: NextRequest) {
  if (!sameOrigin(request)) return adminJson({ error: "درخواست نامعتبر است." }, 403);
  return endAdminSession();
}
