import type { I18nText, Lang } from "@/api/types";

export const LANGS: { code: Lang; name: string; native: string }[] = [
  { code: "ml", name: "Malayalam", native: "മലയാളം" },
  { code: "en", name: "English", native: "English" },
  { code: "hi", name: "Hindi", native: "हिन्दी" },
  { code: "ta", name: "Tamil", native: "தமிழ்" },
];
export const langName = (code: Lang) => LANGS.find((l) => l.code === code)!.name;

/** What a form holds: every language, empty when there is no text. */
export type TextDraft = Record<Lang, string>;
export const toDraft = (t?: I18nText | null): TextDraft => ({ ml: t?.ml ?? "", en: t?.en ?? "", hi: t?.hi ?? "", ta: t?.ta ?? "" });

/** Back to the backend's shape. Null when every language is empty. */
export function fromDraft(d: TextDraft): I18nText | null {
  const [ml, en, hi, ta] = [d.ml, d.en, d.hi, d.ta].map((s) => s.trim());
  if (!ml && !en && !hi && !ta) return null;
  return { ml, en, ...(hi ? { hi } : {}), ...(ta ? { ta } : {}) };
}

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 54).replace(/-+$/, "");
