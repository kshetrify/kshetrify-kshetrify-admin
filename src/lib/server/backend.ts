import "server-only";
import { apiBaseUrl } from "./config";

/** The free hosting tier can take most of a minute to wake up. */
const TIMEOUT_MS = 70_000;

export function backendFetch(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${apiBaseUrl()}${path}`, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

export const errorJson = (status: number, message: string, code: string) =>
  Response.json({ statusCode: status, message, code }, { status });

export const unreachable = () =>
  errorJson(502, "The server did not answer. It may be waking up; try again in a minute.", "backend-unreachable");
