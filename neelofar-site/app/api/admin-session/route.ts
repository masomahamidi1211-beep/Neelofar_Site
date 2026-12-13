import type { NextRequest } from "next/server";
import { adminJson, hasAdminSession } from "../../lib/admin-session";

export function GET(request: NextRequest) {
  const authenticated = hasAdminSession(request);
  return adminJson({ authenticated }, authenticated ? 200 : 401);
}
