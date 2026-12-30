import type { ApiError } from "./types";

export type ApiRequest = {
  path: string;
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
};
export type ApiResult = { data: unknown } | { error: ApiError };

const RENEWED_AT = "ks-session-renewed-at";

const lastRenewal = () => {
  try {
    return Number(localStorage.getItem(RENEWED_AT)) || 0;
  } catch {
    return 0;
  }
};

let renewing: Promise<ApiError | null> | null = null;

async function renew(startedAt: number): Promise<ApiError | null> {
  if (lastRenewal() > startedAt) return null; // another tab did it while this one waited
  const res = await fetch("/api/session/refresh", { method: "POST" });
  if (!res.ok) return toError(res);
  try {
    localStorage.setItem(RENEWED_AT, String(Date.now()));
  } catch {
    /* storage is off: only the check between tabs is lost */
  }
  return null;
}

/** One renewal at a time, across every open tab: the backend treats a refresh token used twice as stolen. */
function renewSession(startedAt: number): Promise<ApiError | null> {
  if (renewing) return renewing;
  const run = async () => {
    if (!navigator.locks) return renew(startedAt);
    let result: ApiError | null = null;
    await navigator.locks.request("ks-session", async () => {
      result = await renew(startedAt);
    });
    return result;
  };
  renewing = run().finally(() => {
    renewing = null;
  });
  return renewing;
}

async function toError(res: Response): Promise<ApiError> {
  const body = await res.json().catch(() => null);
  return {
    status: res.status,
    message:
      res.status === 429 && !body?.code
        ? "Too many requests. Wait a minute, then try again."
        : (body?.message ?? `The server answered with an error (${res.status}).`),
    code: body?.code,
    errors: Array.isArray(body?.errors) ? body.errors : undefined,
  };
}

export async function liveRequest({ path, method = "GET", query, body }: ApiRequest): Promise<ApiResult> {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined) params.set(k, String(v));
  // signing in and the account are handled by the panel itself; everything else goes on to the backend
  const url = `${path.startsWith("/session/") ? "/api" : "/api/backend"}${path}${params.size ? `?${params}` : ""}`;
  const send = () =>
    fetch(url, {
      method,
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  try {
    const startedAt = Date.now();
    let res = await send();
    if (res.status === 401) {
      const failed = await renewSession(startedAt);
      if (failed) {
        // a full load, so nothing already fetched stays in memory
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        if (failed.status === 401) window.location.assign("/login?ended=1");
        return { error: failed };
      }
      res = await send();
    }
    if (!res.ok) return { error: await toError(res) };
    return { data: res.status === 204 ? null : await res.json() };
  } catch {
    return { error: { status: 0, message: "No connection. Check your internet and try again.", code: "offline" } };
  }
}
