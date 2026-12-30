/** The backend's shapes. Malayalam and English are always present in content; Hindi and Tamil when translated. */
export type I18nText = { ml: string; en: string; hi?: string; ta?: string };
export type Lang = "ml" | "en" | "hi" | "ta";

export type Page<T> = { items: T[]; page: number; limit: number; total: number; hasMore: boolean };

export type Deity = { id: string; name: I18nText };
export type Temple = { id: string; name: I18nText };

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

/** The backend's error shape: { statusCode, message, code?, errors? } */
export type ApiError = { status: number; message: string; code?: string; errors?: string[] };
