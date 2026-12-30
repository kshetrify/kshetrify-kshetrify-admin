import { timingSafeEqual } from "node:crypto";
import { DEMO_CREDENTIALS } from "@/lib/demo/credentials";
import { backendFetch, errorJson, unreachable } from "@/lib/server/backend";
import { mode } from "@/lib/server/config";
import { clearSession, fromThisSite, readTokens, saveDemoSession, saveTokens } from "@/lib/server/session";

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Sign in. */
export async function POST(req: Request) {
  if (!fromThisSite(req)) return errorJson(403, "Not allowed", "cross-site");
  const body = (await req.json().catch(() => null)) as { email?: unknown; password?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email || !password) return errorJson(400, "Enter your email and password.", "missing-fields");

  if (mode() === "demo") {
    if (!same(email, DEMO_CREDENTIALS.email) || !same(password, DEMO_CREDENTIALS.password)) {
      return errorJson(401, "Wrong email or password.", "admin-invalid-credentials");
    }
    await saveDemoSession();
    return new Response(null, { status: 204 });
  }

  try {
    const res = await backendFetch("/admin/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": req.headers.get("user-agent") ?? "" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) return errorJson(res.status, data?.message ?? "Could not sign in.", data?.code ?? "sign-in-failed");
    await saveTokens(data);
    return new Response(null, { status: 204 });
  } catch {
    return unreachable();
  }
}

/** Sign out. The cookies go even when the backend cannot be reached. */
export async function DELETE(req: Request) {
  if (!fromThisSite(req)) return errorJson(403, "Not allowed", "cross-site");
  const { refresh } = await readTokens();
  await clearSession();
  if (mode() === "live" && refresh) {
    await backendFetch("/admin/auth/logout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ refreshToken: refresh }),
    }).catch(() => undefined);
  }
  return new Response(null, { status: 204 });
}
