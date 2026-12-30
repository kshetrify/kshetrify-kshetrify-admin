"use client";

import { useState, type FormEvent } from "react";
import { Button, ErrorNote, Field } from "@/components/ui";
import type { ApiError } from "@/api/types";

export function LoginForm({ ended, sample }: { ended: boolean; sample: { email: string; password: string } | null }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- the pages must see the new cookies
      if (res.ok) return window.location.assign("/");
      const body = await res.json().catch(() => null);
      setError({ status: res.status, message: body?.message ?? "Could not sign in. Try again." });
    } catch {
      setError({ status: 0, message: "No connection. Check your internet and try again." });
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="w-full max-w-sm space-y-5">
      <h1 className="text-3xl font-semibold">Sign in</h1>
      {ended && !error && <p className="rounded-md bg-brass-soft px-4 py-3 text-brass-ink">Your session ended. Sign in to carry on.</p>}
      {error && <ErrorNote error={error} />}
      <Field label="Email">
        {(a) => <input {...a} type="email" required autoComplete="username" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />}
      </Field>
      <Field label="Password">
        {(a) => (
          <div className="flex gap-2">
            <input {...a} type={show ? "text" : "password"} required autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
            <Button aria-pressed={show} aria-label="Show password" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</Button>
          </div>
        )}
      </Field>
      <Button type="submit" look="primary" busy={busy} className="w-full">{busy ? "Signing in…" : "Sign in"}</Button>
      {sample && (
        <div className="rounded-md bg-brass-soft px-4 py-3 text-brass-ink">
          <p className="font-medium">Dummy sign-in for sample data</p>
          <p className="break-all">{sample.email}<br />{sample.password}</p>
          <button type="button" className="mt-1 min-h-6 font-medium underline underline-offset-2" onClick={() => { setEmail(sample.email); setPassword(sample.password); }}>
            Fill these in
          </button>
        </div>
      )}
    </form>
  );
}
