import type {
  Bundle, Deity, DocLang, Festival, Help, Highlight, I18nText, LegalDocument, StatusCategory, StatusPost, Temple, VersionSettings,
} from "@/api/types";
import { addDays, todayIst } from "@/lib/dates";

/* Sample content for running without a backend. Check festival dates before using them anywhere real. */
const t = (ml: string, en: string): I18nText => ({ ml, en });

export const DEITIES: Deity[] = [
  { id: "ayyappa", name: t("ശ്രീ അയ്യപ്പൻ", "Sri Ayyappa") },
  { id: "ganapathy", name: t("ശ്രീ മഹാഗണപതി", "Sri Mahaganapathy") },
  { id: "mahadeva", name: t("ശ്രീ മഹാദേവൻ", "Sri Mahadeva") },
  { id: "murugan", name: t("ശ്രീ മുരുകൻ", "Sri Murugan") },
  { id: "vishnu", name: t("ശ്രീ മഹാവിഷ്ണു", "Sri Mahavishnu") },
];

const temple = (id: string, sortOrder: number, name: I18nText, location: I18nText, district: string, deityId: string): Temple => ({
  id, sortOrder, name, location, district, deityId, kind: null, intro: null, darshanTimings: [], phone: null, rating: null,
  ratingCount: null, lat: null, lon: null, imageKey: null, heroImageKey: null, videoImageKey: null, videoUrl: null,
  imageUrl: null, isFeatured: true, isActive: true,
});

export const temples = (): Temple[] => [
  temple("guruvayur", 0, t("ഗുരുവായൂർ ക്ഷേത്രം", "Guruvayur Temple"), t("ഗുരുവായൂർ, തൃശ്ശൂർ", "Guruvayur, Thrissur"), "thrissur", "vishnu"),
  temple("sabarimala", 1, t("ശബരിമല ക്ഷേത്രം", "Sabarimala Temple"), t("ശബരിമല, പത്തനംതിട്ട", "Sabarimala, Pathanamthitta"), "pathanamthitta", "ayyappa"),
  temple("vadakkunnathan", 2, t("ശ്രീ വടക്കുംനാഥൻ ക്ഷേത്രം", "Sri Vadakkunnathan Temple"), t("തൃശ്ശൂർ, കേരളം", "Thrissur, Kerala"), "thrissur", "mahadeva"),
];

export const highlights = (): Highlight[] => [
  { date: todayIst(), title: t("ഇന്നത്തെ വിശേഷം", "Today's highlight"), description: t("ഒരു സാമ്പിൾ വിശേഷം.", "A sample highlight."), imageKey: null, imageUrl: null, link: "/panchangam" },
];

export const versionSettings = (): VersionSettings => ({
  latestVersion: "", minimumVersion: "", storeUrl: "https://play.google.com/store/apps/details?id=com.kshetrify.app",
  maintenance: false, blockBelowMinimum: true,
  messages: { optional: { en: "", ml: "" }, required: { en: "", ml: "" }, maintenance: { en: "", ml: "" } },
  source: "environment", updatedAt: null, updatedBy: null,
});

export const legal = (): Record<DocLang, LegalDocument>[] => [
  {
    en: { slug: "privacy-policy", title: "Privacy Policy", version: 1, effectiveDate: "2026-01-01", sections: [{ heading: "Sample", paragraphs: ["Sample text. Replace it with your approved policy."] }] },
    ml: { slug: "privacy-policy", title: "സ്വകാര്യതാ നയം", version: 1, effectiveDate: "2026-01-01", sections: [{ heading: "സാമ്പിൾ", paragraphs: ["സാമ്പിൾ വാചകം."] }] },
  },
];

export const help = (): Record<DocLang, Help> => ({
  en: {
    contact: { topLine: "Questions or feedback? Write to us.", replyWithin: "2 working days", email: "support@example.com" },
    faq: [{ topic: "Account", items: [{ q: "Why do I need a mobile number?", a: "It is how you sign in with a one-time code." }] }],
  },
  ml: {
    contact: { topLine: "ചോദ്യങ്ങളോ അഭിപ്രായങ്ങളോ? ഞങ്ങൾക്ക് എഴുതുക.", replyWithin: "2 പ്രവൃത്തി ദിവസം", email: "support@example.com" },
    faq: [{ topic: "അക്കൗണ്ട്", items: [{ q: "മൊബൈൽ നമ്പർ എന്തിന്?", a: "ഒറ്റത്തവണ കോഡ് ഉപയോഗിച്ച് സൈൻ ഇൻ ചെയ്യാൻ." }] }],
  },
});

const festival = (id: string, date: string, ml: string, en: string, isMajor = false, deityId: string | null = null): Festival => ({
  id, date, name: t(ml, en), isMajor, deityId,
  timeLabel: null, observance: null, about: null, significance: null,
  imageKey: null, heroImageKey: null, imageUrl: null, heroImageUrl: null, templeId: null, hasDetails: false,
});

export const festivals = (): Festival[] => [
  festival("mandala-pooja", "2026-12-27", "മണ്ഡലപൂജ", "Mandala Pooja", true, "ayyappa"),
  {
    ...festival("makaravilakku", "2027-01-15", "മകരവിളക്ക്", "Makaravilakku", true, "ayyappa"),
    templeId: "sabarimala",
    hasDetails: true,
    observance: t("ശബരിമല തീർത്ഥാടനകാലത്തിന്റെ സമാപനം", "The close of the Sabarimala pilgrimage season"),
    about: t("ശബരിമലയിലെ പ്രധാന ഉത്സവം.", "The main festival at Sabarimala."),
  },
  festival("pongal-2027", "2027-01-15", "പൊങ്കൽ", "Pongal"),
  festival("thaipooyam-2027", "2027-01-22", "തൈപ്പൂയം", "Thaipooyam", false, "murugan"),
  festival("attukal-pongala-2027", "2027-02-22", "ആറ്റുകാൽ പൊങ്കാല", "Attukal Pongala", true),
  festival("shivaratri", "2027-03-06", "മഹാശിവരാത്രി", "Maha Shivaratri", true, "mahadeva"),
  festival("vishu-2027", "2027-04-15", "വിഷു", "Vishu", true, "vishnu"),
  festival("thrissur-pooram-2027", "2027-04-17", "തൃശ്ശൂർ പൂരം", "Thrissur Pooram", true, "mahadeva"),
];

export const CATEGORIES: StatusCategory[] = [
  { id: "good-morning", name: t("സുപ്രഭാതം", "Good morning") },
  { id: "good-night", name: t("ശുഭരാത്രി", "Good night") },
  { id: "festival-wishes", name: t("ഉത്സവ ആശംസകൾ", "Festival wishes") },
  { id: "devotional-quotes", name: t("ഭക്തി വചനങ്ങൾ", "Devotional quotes") },
  { id: "mantras", name: t("മന്ത്രങ്ങൾ", "Mantras") },
  { id: "birthday-blessings", name: t("ജന്മദിന ആശംസകൾ", "Birthday blessings") },
];

const post = (n: number, categoryId: string, daysAgo: number, tag: I18nText, caption: I18nText, likes: number, shares: number): StatusPost => ({
  id: `00000000-0000-4000-8000-00000000000${n}`,
  categoryId, tag, caption, deityId: null, imageKey: null, imageUrl: null,
  likesCount: likes, sharesCount: shares, isPublished: true,
  publishedAt: `${addDays(todayIst(), -daysAgo)}T00:30:00.000Z`,
});

export const posts = (): StatusPost[] => [
  post(1, "good-morning", 1, t("സുപ്രഭാതം", "Good morning"), t("നല്ലൊരു ദിവസം ആശംസിക്കുന്നു.", "Wishing you a good day."), 128, 46),
  post(2, "mantras", 2, t("ഓം നമഃ ശിവായ", "Om Namah Shivaya"), t("ഇന്നത്തെ ജപം.", "Today's chant."), 94, 31),
  post(3, "festival-wishes", 3, t("മണ്ഡലപൂജ ആശംസകൾ", "Mandala Pooja wishes"), t("സ്വാമിയേ ശരണമയ്യപ്പ.", "Swamiye Saranam Ayyappa."), 211, 87),
  post(4, "good-night", 4, t("ശുഭരാത്രി", "Good night"), t("സമാധാനം നിറഞ്ഞ രാത്രി.", "A peaceful night to you."), 57, 12),
];

const EN = {
  "common.back": "Back", "common.cancel": "Cancel", "common.close": "Close", "common.done": "Done",
  "common.language": "Language", "common.loading": "Loading", "common.log_out": "Log out", "common.today": "Today",
  "festivals.days_left": "{days} days left", "festivals.remind_me": "Remind me", "festivals.title": "Festivals",
  "status.good_morning": "Good morning", "status.share": "Share", "status.title": "Share your blessings",
};

export const bundles = (): Bundle[] => [
  { lang: "en", version: 1, minAppVersion: null, strings: EN },
  {
    lang: "ml", version: 1, minAppVersion: null,
    strings: {
      "common.back": "തിരികെ", "common.cancel": "റദ്ദാക്കുക", "common.close": "അടയ്ക്കുക", "common.done": "ശരി",
      "common.language": "ഭാഷ", "common.loading": "ലോഡ് ചെയ്യുന്നു", "common.log_out": "ലോഗൗട്ട്", "common.today": "ഇന്ന്",
      "festivals.days_left": "{days} ദിവസം കൂടി", "festivals.remind_me": "ഓർമ്മിപ്പിക്കുക", "festivals.title": "ഉത്സവങ്ങൾ",
      "status.good_morning": "സുപ്രഭാതം", "status.share": "പങ്കിടുക", "status.title": "അനുഗ്രഹങ്ങൾ പങ്കിടാം",
    },
  },
  {
    lang: "hi", version: 1, minAppVersion: null,
    strings: {
      "common.back": "वापस", "common.cancel": "रद्द करें", "common.close": "बंद करें", "common.language": "भाषा",
      "common.today": "आज", "festivals.days_left": "{days} दिन बाकी", "festivals.title": "त्योहार", "status.good_morning": "सुप्रभात",
    },
  },
  {
    lang: "ta", version: 1, minAppVersion: null,
    strings: {
      "common.back": "பின்செல்", "common.cancel": "ரத்து செய்", "common.close": "மூடு", "common.language": "மொழி",
      "common.today": "இன்று", "festivals.title": "திருவிழாக்கள்", "status.good_morning": "காலை வணக்கம்",
    },
  },
];
