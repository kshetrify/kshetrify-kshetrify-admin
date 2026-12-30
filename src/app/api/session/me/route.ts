import { DEMO_CREDENTIALS } from "@/lib/demo/credentials";
import { backendFetch, errorJson, unreachable } from "@/lib/server/backend";
import { mode } from "@/lib/server/config";
import { hasSession, readTokens } from "@/lib/server/session";

/** Who is signed in. */
export async function GET() {
  if (mode() === "demo") {
    if (!(await hasSession())) return errorJson(401, "Please sign in again.", "session-ended");
    return Response.json({ id: "demo", email: DEMO_CREDENTIALS.email, name: "Sample admin", lastLoginAt: null });
  }
  const { access } = await readTokens();
  if (!access) return errorJson(401, "Session needs renewing", "admin-token-invalid");
  try {
    const res = await backendFetch("/admin/auth/me", { headers: { authorization: `Bearer ${access}` } });
    return Response.json(await res.json(), { status: res.status, headers: { "cache-control": "no-store" } });
  } catch {
    return unreachable();
  }
}
