import type { NextRequest } from "next/server";
import { backendFetch, errorJson, unreachable } from "@/lib/server/backend";
import { mode } from "@/lib/server/config";
import { fromThisSite, readTokens } from "@/lib/server/session";

/** Parts of the backend the panel uses. Add a name here when a new screen needs it. */
const ALLOWED = new Set(["deities", "festivals", "help", "home", "i18n", "legal", "notifications", "status", "temples"]);
/** Under /admin. Never "auth": its answers hold tokens, which only src/app/api/session may handle. */
const ALLOWED_ADMIN = new Set(["app-version", "help", "legal"]);
const isAllowed = (path: string[]) =>
  (path[0] === "admin" ? ALLOWED_ADMIN.has(path[1]) : ALLOWED.has(path[0])) && !path.some((p) => p === "." || p === "..");

/** Passes a request on to the backend with the admin's token, which stays out of the browser's reach. */
async function forward(req: NextRequest, ctx: RouteContext<"/api/backend/[...path]">) {
  if (mode() === "demo") return errorJson(503, "No backend is connected.", "no-backend");
  if (req.method !== "GET" && !fromThisSite(req)) return errorJson(403, "Not allowed", "cross-site");

  const { path } = await ctx.params;
  if (!isAllowed(path)) {
    return errorJson(404, "Not found", "not-found");
  }
  const { access } = await readTokens();
  if (!access) return errorJson(401, "Session needs renewing", "admin-token-invalid");

  const body = req.method === "GET" || req.method === "DELETE" ? undefined : await req.text();
  try {
    const res = await backendFetch(`/${path.map(encodeURIComponent).join("/")}${req.nextUrl.search}`, {
      method: req.method,
      headers: {
        authorization: `Bearer ${access}`,
        ...(body ? { "content-type": "application/json" } : {}),
      },
      body: body || undefined,
    });
    if (res.status === 204) return new Response(null, { status: 204 });
    return new Response(await res.text(), {
      status: res.status,
      headers: {
        "content-type": res.headers.get("content-type") ?? "application/json",
        "cache-control": "no-store",
      },
    });
  } catch {
    return unreachable();
  }
}

export { forward as GET, forward as POST, forward as PATCH, forward as PUT, forward as DELETE };
