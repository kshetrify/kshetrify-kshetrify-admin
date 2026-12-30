"use client";

import clsx from "clsx";
import { Bell, CalendarDays, Image as ImageIcon, Languages, LayoutDashboard, LogOut, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { resetDemo } from "@/lib/demo/server";
import type { Mode } from "@/lib/server/config";
import { Logo } from "./Logo";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/festivals", label: "Festivals", icon: CalendarDays },
  { href: "/status", label: "Status posts", icon: ImageIcon },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/languages", label: "Languages", icon: Languages },
];

export function Shell({ mode, children }: { mode: Mode; children: ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  async function signOut() {
    setLeaving(true);
    await fetch("/api/session", { method: "DELETE" }).catch(() => undefined);
    // a full load, so nothing already fetched stays in memory
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }

  return (
    <div className="md:grid md:min-h-dvh md:grid-cols-[14.5rem_minmax(0,1fr)]">
      <a href="#main" className="sr-only z-50 rounded bg-white px-4 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>
      <div className="bg-leaf text-white">
        <div className="md:sticky md:top-0 md:flex md:h-dvh md:flex-col">
          <div className="flex items-center justify-between px-4 py-3 md:px-5 md:py-6">
            <Link href="/" className="flex items-center gap-2.5 rounded text-xl font-semibold outline-offset-4 focus-visible:outline-white">
              <Logo className="size-8" /> Kshetrify
            </Link>
            <button
              type="button"
              aria-expanded={open}
              aria-controls="nav"
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen(!open)}
              className="grid size-11 place-items-center rounded-md hover:bg-white/10 focus-visible:outline-white md:hidden"
            >
              {open ? <X aria-hidden /> : <Menu aria-hidden />}
            </button>
          </div>
          <nav id="nav" aria-label="Main" className={clsx("flex-1 flex-col px-3 pb-4 md:flex", open ? "flex" : "hidden")}>
            {NAV.map(({ href, label, icon: Icon }) => {
              const on = href === "/" ? path === "/" : path.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={on ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={clsx(
                    "mb-0.5 flex min-h-11 items-center gap-3 rounded-md px-3 focus-visible:outline-white",
                    on ? "bg-white font-semibold text-leaf" : "text-white/90 hover:bg-white/10",
                  )}
                >
                  <Icon className="size-5" strokeWidth={1.75} aria-hidden /> {label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={signOut}
              disabled={leaving}
              className="flex min-h-11 items-center gap-3 rounded-md px-3 text-white/90 hover:bg-white/10 focus-visible:outline-white md:mt-auto"
            >
              <LogOut className="size-5" strokeWidth={1.75} aria-hidden /> Sign out
            </button>
          </nav>
        </div>
      </div>

      <div className="min-w-0">
        {mode === "demo" && (
          <p className="flex flex-wrap items-center justify-center gap-x-3 bg-brass-soft px-4 py-2 text-sm text-brass-ink">
            Sample data. Nothing here reaches the app.
            <button
              type="button"
              className="min-h-6 font-medium underline underline-offset-2"
              onClick={() => {
                resetDemo();
                try {
                  localStorage.removeItem("ks-shelf-demo");
                } catch {
                  /* nothing stored */
                }
                window.location.reload();
              }}
            >
              Reset sample data
            </button>
          </p>
        )}
        <main id="main" className="mx-auto max-w-[78rem] px-4 py-7 md:px-8">{children}</main>
      </div>
    </div>
  );
}
