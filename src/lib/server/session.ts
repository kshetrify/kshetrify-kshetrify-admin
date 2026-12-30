import "server-only";
import { cookies } from "next/headers";
import { mode } from "./config";

const ACCESS = "ks_admin_access";
const REFRESH = "ks_admin_refresh";
const DEMO = "ks_admin_demo";

/** What the backend returns from /admin/auth/login and /admin/auth/refresh. */
export type AdminTokens = {
  accessToken: string;
  refreshToken: string;
  /** Seconds */
  expiresIn: number;
  refreshExpiresAt: string;
};

/** The browser's scripts cannot read these cookies, and other sites cannot make the browser send them. */
const base = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

export async function saveTokens(t: AdminTokens) {
  const jar = await cookies();
  // end a little early, so a token does not run out on its way to the backend
  jar.set(ACCESS, t.accessToken, { ...base, maxAge: Math.max(30, t.expiresIn - 30) });
  jar.set(REFRESH, t.refreshToken, { ...base, expires: new Date(t.refreshExpiresAt) });
}

export async function saveDemoSession() {
  (await cookies()).set(DEMO, "1", { ...base, maxAge: 60 * 60 * 24 * 7 });
}

export async function readTokens() {
  const jar = await cookies();
  return { access: jar.get(ACCESS)?.value ?? null, refresh: jar.get(REFRESH)?.value ?? null };
}

export async function clearSession() {
  const jar = await cookies();
  for (const name of [ACCESS, REFRESH, DEMO]) jar.delete(name);
}

/** Decides only which page to show. The backend checks the token on every request that matters. */
export async function hasSession(): Promise<boolean> {
  const jar = await cookies();
  return mode() === "demo" ? jar.has(DEMO) : jar.has(REFRESH);
}

/** Requests that change something must come from the panel's own pages. */
export function fromThisSite(req: Request): boolean {
  const site = req.headers.get("sec-fetch-site");
  return site === null || site === "same-origin";
}
