/** The backend's shapes. Malayalam and English are always present in content; Hindi and Tamil when translated. */
export type I18nText = { ml: string; en: string; hi?: string; ta?: string };
export type Lang = "ml" | "en" | "hi" | "ta";

export type Page<T> = { items: T[]; page: number; limit: number; total: number; hasMore: boolean };

export type Deity = { id: string; name: I18nText };
export type Temple = {
  id: string;
  name: I18nText;
  kind: I18nText | null;
  location: I18nText;
  district: string | null;
  deityId: string | null;
  intro: I18nText | null;
  darshanTimings: I18nText[];
  phone: string | null;
  rating: number | null;
  ratingCount: number | null;
  lat: number | null;
  lon: number | null;
  imageKey: string | null;
  heroImageKey: string | null;
  videoImageKey: string | null;
  videoUrl: string | null;
  imageUrl: string | null;
  isFeatured: boolean;
  /** Off: hidden from the app */
  isActive: boolean;
  sortOrder: number;
};
export type TempleInput = Omit<Temple, "imageUrl">;

export type Festival = {
  id: string;
  name: I18nText;
  /** YYYY-MM-DD */
  date: string;
  timeLabel: I18nText | null;
  observance: I18nText | null;
  about: I18nText | null;
  significance: I18nText | null;
  imageKey: string | null;
  heroImageKey: string | null;
  imageUrl: string | null;
  heroImageUrl: string | null;
  deityId: string | null;
  templeId: string | null;
  hasDetails: boolean;
  isMajor: boolean;
};

type FestivalText = "timeLabel" | "observance" | "about" | "significance";
export type FestivalInput = Pick<Festival, "id" | "name" | "date"> &
  Partial<Pick<Festival, FestivalText | "imageKey" | "heroImageKey" | "deityId" | "templeId" | "hasDetails" | "isMajor">>;

export type StatusCategory = { id: string; name: I18nText };

export type StatusPost = {
  id: string;
  categoryId: string;
  deityId: string | null;
  tag: I18nText;
  caption: I18nText;
  imageKey: string | null;
  imageUrl: string | null;
  likesCount: number;
  sharesCount: number;
  isPublished: boolean;
  /** ISO time; in the future = scheduled */
  publishedAt: string;
};

export type StatusPostInput = Pick<StatusPost, "categoryId" | "tag" | "caption"> &
  Partial<Pick<StatusPost, "deityId" | "imageKey" | "imageUrl" | "isPublished" | "publishedAt">>;

export type NotificationKind = "festival" | "panchang" | "temple" | "sannidhi" | "status" | "app";

export type NotificationInput = {
  kind: NotificationKind;
  title: I18nText;
  body: I18nText;
  link?: string;
  sentAt?: string;
  push?: boolean;
};

export type SentNotification = {
  id: string;
  kind: NotificationKind;
  title: I18nText;
  body: I18nText;
  link: string | null;
  sentAt: string;
  /** Phones the alert was handed to */
  pushed: number;
};

export type BundleVersion = {
  lang: Lang;
  version: number;
  keyCount: number;
  minAppVersion: string | null;
  isPublished: boolean;
  notes: string | null;
  publishedAt: string;
};

export type Bundle = { lang: Lang; version: number; minAppVersion: string | null; strings: Record<string, string> };

export type MissingReport = {
  baseVersion: number | null;
  languages: { lang: Lang; version: number | null; total: number; translated: number; percent: number; missingKeys: string[] }[];
};

export type PublishResult = { lang: Lang; version: number; keyCount: number; unchanged: boolean; warnings: string[] };

export type Admin = { id: string; email: string; name: string | null; lastLoginAt: string | null };

export type Highlight = {
  /** YYYY-MM-DD, one per day */
  date: string;
  title: I18nText;
  description: I18nText | null;
  imageKey: string | null;
  imageUrl: string | null;
  link: string | null;
};
export type HighlightInput = Pick<Highlight, "date" | "title"> & { description?: I18nText; imageKey?: string; link?: string };

/** App versions, legal documents and help exist in these two languages only. */
export type DocLang = "en" | "ml";

export type MessageKind = "optional" | "required" | "maintenance";
export type VersionRules = {
  /** Empty = no rule */
  latestVersion: string;
  minimumVersion: string;
  storeUrl: string;
  maintenance: boolean;
  blockBelowMinimum: boolean;
  messages: Record<MessageKind, Record<DocLang, string>>;
};
export type VersionSettings = VersionRules & { source: "database" | "environment"; updatedAt: string | null; updatedBy: string | null };
export type VersionChange = { id: string; settings: VersionRules; changedBy: string; createdAt: string };
/** Fields left out keep their value; an empty text clears it. */
export type VersionInput = Partial<
  Omit<VersionRules, "messages"> & Record<`${MessageKind}${"En" | "Ml"}`, string>
>;

export type LegalSummary = { slug: string; title: string; version: number; effectiveDate: string };
export type LegalSection = { heading?: string; paragraphs: string[] };
export type LegalText = { title: string; sections: LegalSection[] };
export type LegalDocument = LegalSummary & { sections: LegalSection[] };
export type LegalInput = { slug: string; version: number; effectiveDate: string; requiresConsent?: boolean; en: LegalText; ml?: LegalText };

export type HelpGroup = { topic: string; items: { q: string; a: string }[] };
export type Help = { contact: { topLine: string; replyWithin: string; email: string }; faq: HelpGroup[] };
export type HelpInput = { lang: DocLang; contact: { topLine: string; replyWithin: string }; faq: HelpGroup[] };

/** The backend's error shape: { statusCode, message, code?, errors? } */
export type ApiError = { status: number; message: string; code?: string; errors?: string[] };
