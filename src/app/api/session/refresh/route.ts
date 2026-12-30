import { backendFetch, errorJson, unreachable } from "@/lib/server/backend";
import { clearSession, fromThisSite, readTokens, saveTokens } from "@/lib/server/session";

/**
 * Gets a new access token. The backend accepts each refresh token once and ends every session when one is
 * used twice, so the browser must call this one at a time (see src/api/request.ts).
 */
export async function POST(req: Request) {
  if (!fromThisSite(req)) return errorJson(403, "Not allowed", "cross-site");
  const { refresh } = await readTokens();
  if (!refresh) return errorJson(401, "Please sign in again.", "session-ended");
  try {
    const res = await backendFetch("/admin/auth/refresh", {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": req.headers.get("user-agent") ?? "" },
      body: JSON.stringify({ refreshToken: refresh }),
    });
    if (res.status === 401 || res.status === 403) {
      await clearSession();
      return errorJson(401, "Please sign in again.", "session-ended");
    }
    if (!res.ok) return errorJson(res.status, "Could not renew your session. Try again.", "refresh-failed");
    await saveTokens(await res.json());
    return new Response(null, { status: 204 });
  } catch {
    return unreachable();
  }
}
