import type { MessageKind, VersionRules } from "@/api/types";

/** The backend's version format: 1, 1.2 or 1.2.3 */
export const VERSION = /^\d+(\.\d+){0,2}$/;

/** Negative when a is older than b. "1.2" and "1.2.0" are the same. */
export function compareVersions(a: string, b: string): number {
  const x = a.split(".").map(Number);
  const y = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  return 0;
}

export const MESSAGES: { kind: MessageKind; label: string; hint: string }[] = [
  { kind: "optional", label: "Update available", hint: "People can close it and carry on" },
  { kind: "required", label: "Update needed", hint: "Shown to versions that may no longer be used" },
  { kind: "maintenance", label: "Maintenance", hint: "Shown to everyone while maintenance is on" },
];

/** What one save changed, in words. */
export function describeChange(now: VersionRules, before: VersionRules | undefined): string {
  if (!before) return "First saved settings";
  const out: string[] = [];
  if (now.maintenance !== before.maintenance) out.push(`Maintenance ${now.maintenance ? "on" : "off"}`);
  if (now.latestVersion !== before.latestVersion) out.push(`Newest version ${now.latestVersion || "cleared"}`);
  if (now.minimumVersion !== before.minimumVersion) out.push(`Oldest allowed version ${now.minimumVersion || "cleared"}`);
  if (now.blockBelowMinimum !== before.blockBelowMinimum) out.push(`Blocking ${now.blockBelowMinimum ? "on" : "off"}`);
  if (now.storeUrl !== before.storeUrl) out.push("Store link");
  if (JSON.stringify(now.messages) !== JSON.stringify(before.messages)) out.push("Messages");
  return out.join(", ") || "Saved without changes";
}
