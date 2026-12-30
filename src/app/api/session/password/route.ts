import { backendFetch, errorJson, unreachable } from "@/lib/server/backend";
import { mode } from "@/lib/server/config";
import { fromThisSite, readTokens, saveTokens } from "@/lib/server/session";

/** Changes the password. The backend signs out every other session and gives this one new tokens. */
export async function POST(req: Request) {
  if (!fromThisSite(req)) return errorJson(403, "Not allowed", "cross-site");
  if (mode() === "demo") return errorJson(400, "The dummy password cannot be changed.", "demo");
  const { access } = await readTokens();
  if (!access) return errorJson(401, "Session needs renewing", "admin-token-invalid");
  const body = (await req.json().catch(() => null)) as { currentPassword?: unknown; newPassword?: unknown } | null;
  if (typeof body?.currentPassword !== "string" || typeof body.newPassword !== "string") {
    return errorJson(400, "Enter both passwords.", "missing-fields");
  }
  try {
    const res = await backendFetch("/admin/auth/change-password", {
      method: "POST",
      headers: {
        authorization: `Bearer ${access}`,
        "content-type": "application/json",
        "user-agent": req.headers.get("user-agent") ?? "",
      },
      body: JSON.stringify({ currentPassword: body.currentPassword, newPassword: body.newPassword }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      // a wrong current password also comes back as 401, which must not look like an ended session
      const wrong = data?.code === "admin-invalid-credentials";
      return Response.json(
        { ...data, message: wrong ? "The current password is wrong." : (data?.message ?? "Could not change the password.") },
        { status: wrong ? 400 : res.status },
      );
    }
    await saveTokens(data);
    return new Response(null, { status: 204 });
  } catch {
    return unreachable();
  }
}
