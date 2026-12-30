/** Everything in the panel is in Indian time, whatever the computer is set to. */
const TZ = "Asia/Kolkata";
const IST_MS = 330 * 60_000;

export const todayIst = () => new Date(Date.now() + IST_MS).toISOString().slice(0, 10);

export function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/** The calendar day, in India, of a moment. */
export const dayOf = (moment: string) => new Date(Date.parse(moment) + IST_MS).toISOString().slice(0, 10);

const day = (opts: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", ...opts });
  return (iso: string) => f.format(new Date(`${iso}T00:00:00Z`));
};
export const longDate = day({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const shortDate = day({ day: "numeric", month: "short" });
export const weekdayShort = day({ weekday: "short" });
export const monthName = day({ month: "long" });
export const monthYear = day({ month: "long", year: "numeric" });

const momentFormat = new Intl.DateTimeFormat("en-IN", {
  timeZone: TZ, day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit",
});
export const dateTime = (moment: string) => momentFormat.format(new Date(moment));

export const isToCome = (moment: string) => Date.parse(moment) > Date.now();

/** For <input type="datetime-local">, read as Indian time. */
export const toInput = (moment: string) => new Date(Date.parse(moment) + IST_MS).toISOString().slice(0, 16);
export const fromInput = (value: string) => new Date(`${value}:00+05:30`).toISOString();

export function relativeDay(iso: string, today = todayIst()): string {
  const n = daysBetween(today, iso);
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  if (n === -1) return "yesterday";
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}
