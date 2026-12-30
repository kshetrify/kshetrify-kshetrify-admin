/** The backend's rules for interface text, checked here too so mistakes show while typing. */
export const KEY_PATTERN = /^[a-z0-9]+(?:[._-][a-z0-9]+)*$/i;

/** "{days} days left" → ["days"] */
export const placeholders = (text: string): string[] =>
  [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();

/** What is wrong with a translation, or null. */
export function textProblem(english: string, text: string): string | null {
  const want = placeholders(english);
  if (placeholders(text).join() === want.join()) return null;
  return want.length
    ? `Keep ${want.map((p) => `{${p}}`).join(" and ")} exactly as in the English text.`
    : "Remove the {…} part: the English text has none.";
}
