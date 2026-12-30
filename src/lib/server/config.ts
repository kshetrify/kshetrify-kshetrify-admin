import "server-only";

/** Backend address, e.g. https://api.example.com/v1. Read on the server only; the browser never sees it. */
export function apiBaseUrl(): string {
  return (process.env.API_BASE_URL ?? "").trim().replace(/\/+$/, "");
}

export type Mode = "demo" | "live";

/** No backend address: the panel runs on sample data kept in the browser. */
export const mode = (): Mode => (apiBaseUrl() ? "live" : "demo");
