import type { ApiRequest, ApiResult } from "@/api/request";
import type {
  Bundle, BundleVersion, DocLang, Festival, Help, HelpInput, Highlight, Lang, LegalDocument, LegalInput, MessageKind, StatusPost,
  Temple, VersionChange, VersionInput, VersionSettings,
} from "@/api/types";
import { todayIst } from "@/lib/dates";
import { DEMO_CREDENTIALS } from "./credentials";
import { textProblem } from "@/lib/i18nRules";
import * as sample from "./data";

/*
 * Stands in for the backend while API_BASE_URL is empty: same addresses, same answers, same limits (for
 * example, hidden posts are not listed). Changes are kept in this browser.
 */
type StoredBundle = Bundle & Pick<BundleVersion, "isPublished" | "notes" | "publishedAt">;
type Db = {
  festivals: Festival[];
  posts: StatusPost[];
  bundles: StoredBundle[];
  temples: Temple[];
  highlights: Highlight[];
  version: VersionSettings;
  versionHistory: VersionChange[];
  legal: Record<DocLang, LegalDocument>[];
  help: Record<DocLang, Help>;
};

const STORE = "ks-demo-v1";
let db: Db | null = null;

function load(): Db {
  if (db) return db;
  let saved: Partial<Db> = {};
  try {
    saved = JSON.parse(localStorage.getItem(STORE) ?? "{}");
  } catch {
    /* unreadable: start again */
  }
  const publishedAt = new Date().toISOString();
  return (db = {
    festivals: sample.festivals(),
    posts: sample.posts(),
    bundles: sample.bundles().map((b) => ({ ...b, isPublished: true, notes: null, publishedAt })),
    temples: sample.temples(),
    highlights: sample.highlights(),
    version: sample.versionSettings(),
    versionHistory: [],
    legal: sample.legal(),
    help: sample.help(),
    ...saved,
  });
}

function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify(db));
  } catch {
    /* storage is off: changes last until the page is reloaded */
  }
}

export function resetDemo() {
  db = null;
  try {
    localStorage.removeItem(STORE);
  } catch {
    /* nothing stored */
  }
}

class Fail extends Error {
  constructor(readonly status: number, message: string, readonly code: string, readonly errors?: string[]) {
    super(message);
  }
}

const page = <T>(items: T[], q: ApiRequest["query"]) => {
  const n = Number(q?.page ?? 1);
  const limit = Number(q?.limit ?? 20);
  return { items: items.slice((n - 1) * limit, n * limit), page: n, limit, total: items.length, hasMore: n * limit < items.length };
};

const url = (key: string | null | undefined) => (key && /^https?:/.test(key) ? key : null);
const newest = (d: Db, lang: string) =>
  d.bundles.filter((b) => b.lang === lang && b.isPublished).sort((a, b) => b.version - a.version)[0];
const info = (b: StoredBundle): BundleVersion => ({
  lang: b.lang, version: b.version, minAppVersion: b.minAppVersion, isPublished: b.isPublished,
  notes: b.notes, publishedAt: b.publishedAt, keyCount: Object.keys(b.strings).length,
});

function festivalRoutes(d: Db, { method = "GET", query, body }: ApiRequest, id?: string) {
  if (method === "GET") {
    const year = query?.year ? String(query.year) : "";
    return page(
      d.festivals
        .filter((f) => f.date.startsWith(year) && (!query?.upcoming || f.date >= todayIst()))
        .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)),
      query,
    );
  }
  if (method === "POST") {
    const input = body as Festival;
    if (d.festivals.some((f) => f.id === input.id)) throw new Fail(409, "Already exists", "duplicate");
    const blank: Festival = {
      id: "", name: { ml: "", en: "" }, date: "", timeLabel: null, observance: null, about: null, significance: null,
      imageKey: null, heroImageKey: null, imageUrl: null, heroImageUrl: null, deityId: null, templeId: null,
      hasDetails: false, isMajor: false,
    };
    const f = { ...blank, ...input, imageUrl: url(input.imageKey), heroImageUrl: url(input.heroImageKey) };
    d.festivals.push(f);
    return f;
  }
  const i = d.festivals.findIndex((f) => f.id === id);
  if (i < 0) throw new Fail(404, "Festival not found", "festival-not-found");
  if (method === "DELETE") {
    d.festivals.splice(i, 1);
    return null;
  }
  const f = { ...d.festivals[i], ...(body as Partial<Festival>) };
  return (d.festivals[i] = { ...f, imageUrl: url(f.imageKey), heroImageUrl: url(f.heroImageKey) });
}

function postRoutes(d: Db, { method = "GET", query, body }: ApiRequest, id?: string) {
  if (method === "GET") {
    const now = new Date().toISOString();
    const score = (p: StatusPost) => p.likesCount + 2 * p.sharesCount;
    return page(
      d.posts
        .filter((p) => p.isPublished && p.publishedAt <= now && (!query?.category || p.categoryId === query.category))
        .sort((a, b) => (query?.sort === "trending" ? score(b) - score(a) : b.publishedAt.localeCompare(a.publishedAt))),
      query,
    );
  }
  if (method === "POST") {
    const p: StatusPost = {
      id: crypto.randomUUID(), deityId: null, imageKey: null, imageUrl: null, likesCount: 0, sharesCount: 0,
      isPublished: true, publishedAt: new Date().toISOString(), ...(body as Pick<StatusPost, "categoryId" | "tag" | "caption">),
    };
    d.posts.push(p);
    return p;
  }
  const i = d.posts.findIndex((p) => p.id === id);
  if (i < 0) throw new Fail(404, "Post not found", "post-not-found");
  if (method === "DELETE") {
    d.posts.splice(i, 1);
    return null;
  }
  return (d.posts[i] = { ...d.posts[i], ...(body as Partial<StatusPost>) });
}

function textRoutes(d: Db, { method = "GET", query, body }: ApiRequest, [lang, action, version, change]: string[]) {
  const english = newest(d, "en");
  if (lang === "missing") {
    const keys = Object.keys(english?.strings ?? {});
    return {
      baseVersion: english?.version ?? null,
      languages: (["ml", "hi", "ta"] as Lang[]).map((l) => {
        const b = newest(d, l);
        const missingKeys = keys.filter((k) => !(k in (b?.strings ?? {})));
        const translated = keys.length - missingKeys.length;
        return {
          lang: l, version: b?.version ?? null, total: keys.length, translated, missingKeys,
          percent: keys.length ? Math.round((translated / keys.length) * 100) : 0,
        };
      }),
    };
  }
  if (action === "versions" && change) {
    const b = d.bundles.find((x) => x.lang === lang && x.version === Number(version));
    if (!b) throw new Fail(404, "No such version", "bundle-not-found");
    b.isPublished = change === "publish";
    return { lang, version: b.version, isPublished: b.isPublished };
  }
  if (action === "versions") {
    return d.bundles.filter((b) => b.lang === lang).sort((a, b) => b.version - a.version).map(info);
  }
  if (method === "PATCH") {
    const change = body as { set?: Record<string, string>; remove?: string[]; notes?: string; minAppVersion?: string };
    const strings = { ...newest(d, lang)?.strings, ...change.set };
    for (const k of change.remove ?? []) delete strings[k];
    if (lang !== "en") {
      const errors = Object.entries(strings).flatMap(([k, v]) => {
        if (!(k in (english?.strings ?? {}))) return [`keys not in en: ${k}`];
        return textProblem(english.strings[k], v) ? [`placeholders differ from en: ${k}`] : [];
      });
      if (errors.length) throw new Fail(422, "The translations were not published", "translations-invalid", errors);
    }
    const last = Math.max(0, ...d.bundles.filter((b) => b.lang === lang).map((b) => b.version));
    const b: StoredBundle = {
      lang: lang as Lang, version: last + 1, strings, minAppVersion: change.minAppVersion ?? null,
      notes: change.notes ?? null, isPublished: true, publishedAt: new Date().toISOString(),
    };
    d.bundles.push(b);
    return { lang, version: b.version, keyCount: Object.keys(strings).length, unchanged: false, warnings: [] };
  }
  const b = query?.version ? d.bundles.find((x) => x.lang === lang && x.version === Number(query.version)) : newest(d, lang);
  if (!b) throw new Fail(404, `No published ${lang} translations`, "bundle-not-found");
  return b;
}

function templeRoutes(d: Db, { method = "GET", query, body }: ApiRequest, id?: string) {
  if (method === "GET") {
    return page(d.temples.filter((t) => t.isActive).sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id)), query);
  }
  if (method === "POST") {
    const t = body as Temple;
    if (d.temples.some((x) => x.id === t.id)) throw new Fail(409, "Already exists", "duplicate");
    const added = { ...t, imageUrl: url(t.imageKey) };
    d.temples.push(added);
    return added;
  }
  const i = d.temples.findIndex((t) => t.id === id);
  if (i < 0) throw new Fail(404, "Temple not found", "temple-not-found");
  if (method === "DELETE") {
    d.temples.splice(i, 1);
    d.festivals = d.festivals.map((f) => (f.templeId === id ? { ...f, templeId: null } : f));
    return null;
  }
  const t = { ...d.temples[i], ...(body as Partial<Temple>) };
  return (d.temples[i] = { ...t, imageUrl: url(t.imageKey) });
}

function highlightRoutes(d: Db, { method = "GET", body }: ApiRequest) {
  if (method === "GET") return [...d.highlights].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
  const h = { description: null, imageKey: null, link: null, ...(body as Partial<Highlight>) } as Highlight;
  h.imageUrl = url(h.imageKey);
  d.highlights = [...d.highlights.filter((x) => x.date !== h.date), h];
  return h;
}

function versionRoutes(d: Db, { method = "GET", body }: ApiRequest, action?: string) {
  if (action === "history") return d.versionHistory;
  if (method === "GET") return d.version;
  const { optionalEn, optionalMl, requiredEn, requiredMl, maintenanceEn, maintenanceMl, ...rules } = body as VersionInput;
  const old = d.version.messages;
  const text = (k: MessageKind, en?: string, ml?: string) => ({ en: en ?? old[k].en, ml: ml ?? old[k].ml });
  const at = new Date().toISOString();
  const { latestVersion, minimumVersion, storeUrl, maintenance, blockBelowMinimum } = { ...d.version, ...rules };
  const settings = {
    latestVersion, minimumVersion, storeUrl, maintenance, blockBelowMinimum,
    messages: {
      optional: text("optional", optionalEn, optionalMl),
      required: text("required", requiredEn, requiredMl),
      maintenance: text("maintenance", maintenanceEn, maintenanceMl),
    },
  };
  d.versionHistory = [{ id: crypto.randomUUID(), settings, changedBy: DEMO_CREDENTIALS.email, createdAt: at }, ...d.versionHistory];
  return (d.version = { ...settings, source: "database", updatedAt: at, updatedBy: DEMO_CREDENTIALS.email });
}

function publishLegal(d: Db, slug: string, { body }: ApiRequest) {
  const input = body as Omit<LegalInput, "slug">;
  const newest = d.legal.find((x) => x.en.slug === slug)?.en.version ?? 0;
  if (input.version <= newest) throw new Fail(409, `Version must be higher than ${newest}`, "version-not-new");
  const base = { slug, version: input.version, effectiveDate: input.effectiveDate };
  const en = { ...base, ...input.en };
  d.legal = [...d.legal.filter((x) => x.en.slug !== slug), { en, ml: input.ml ? { ...base, ...input.ml } : en }];
  return { ...base, requiresConsent: input.requiresConsent ?? null };
}

function route(d: Db, req: ApiRequest): unknown {
  const [area, ...rest] = req.path.split("/").filter(Boolean).map(decodeURIComponent);
  if (area === "festivals") return festivalRoutes(d, req, rest[0]);
  if (area === "status") return rest[0] === "categories" ? sample.CATEGORIES : postRoutes(d, req, rest[1]);
  if (area === "deities") return sample.DEITIES;
  if (area === "session") {
    if (rest[0] === "me") return { id: "demo", email: DEMO_CREDENTIALS.email, name: "Sample admin", lastLoginAt: null };
    throw new Fail(400, "The dummy password cannot be changed.", "demo");
  }
  if (area === "temples") return templeRoutes(d, req, rest[0]);
  if (area === "home") return highlightRoutes(d, req);
  if (area === "legal") {
    const lang = req.query?.lang === "ml" ? "ml" : "en";
    if (!rest[0]) return d.legal.map((x) => x[lang]).sort((a, b) => a.slug.localeCompare(b.slug));
    const doc = d.legal.find((x) => x.en.slug === rest[0]);
    if (!doc) throw new Fail(404, "Document not found", "legal-not-found");
    return doc[lang];
  }
  if (area === "help") return d.help[req.query?.lang === "ml" ? "ml" : "en"];
  if (area === "admin") {
    if (rest[0] === "app-version") return versionRoutes(d, req, rest[1]);
    if (rest[0] === "legal") return publishLegal(d, rest[1], req);
    if (rest[0] === "help") {
      const lang = rest[1] as DocLang;
      const { contact, faq } = req.body as HelpInput;
      d.help[lang] = { contact: { ...d.help[lang].contact, ...contact }, faq };
      return { lang, groups: faq.length };
    }
  }
  if (area === "i18n") return textRoutes(d, req, rest);
  if (area === "notifications") {
    if (req.method === "DELETE") return null;
    const n = req.body as { sentAt?: string; link?: string };
    return { link: null, ...n, id: crypto.randomUUID(), sentAt: n.sentAt ?? new Date().toISOString(), pushed: 0 };
  }
  throw new Fail(404, "Not found", "not-found");
}

export async function demoRequest(req: ApiRequest): Promise<ApiResult> {
  await new Promise((r) => setTimeout(r, 200));
  try {
    const data = structuredClone(route(load(), req));
    if ((req.method ?? "GET") !== "GET") save();
    return { data };
  } catch (e) {
    if (e instanceof Fail) return { error: { status: e.status, message: e.message, code: e.code, errors: e.errors } };
    throw e;
  }
}
