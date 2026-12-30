import { createApi, type BaseQueryFn } from "@reduxjs/toolkit/query/react";
import { demoRequest } from "@/lib/demo/server";
import type { Mode } from "@/lib/server/config";
import { liveRequest, type ApiRequest } from "./request";
import type {
  ApiError, Bundle, BundleVersion, Deity, Festival, FestivalInput, Lang, MissingReport, NotificationInput, Page,
  PublishResult, SentNotification, StatusCategory, StatusPost, StatusPostInput, Temple,
} from "./types";

/** The one place that decides between the backend and sample data. */
const baseQuery: BaseQueryFn<ApiRequest, unknown, ApiError> = (req, { extra }) =>
  (extra as { mode: Mode }).mode === "demo" ? demoRequest(req) : liveRequest(req);

export type PostFilter = { category?: string; sort?: "latest" | "trending"; page: number };
export const POSTS_PER_PAGE = 24;

export type TextChange = { lang: Lang; set?: Record<string, string>; remove?: string[]; notes?: string; minAppVersion?: string };

/** Every call the panel makes. To add one: write it here, then allow its first path part in app/api/backend. */
export const api = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: ["Festival", "Post", "Text"],
  refetchOnMountOrArgChange: 60,
  endpoints: (b) => ({
    deities: b.query<Deity[], void>({ query: () => ({ path: "/deities" }) }),
    temples: b.query<Temple[], void>({
      query: () => ({ path: "/temples", query: { limit: 100 } }),
      transformResponse: (r: Page<Temple>) => r.items,
    }),

    /** All festivals of a year, or all coming ones. */
    festivals: b.query<Festival[], { year: number } | { upcoming: true }>({
      async queryFn(arg, _api, _extra, fetchBase) {
        const items: Festival[] = [];
        for (let page = 1; ; page++) {
          const r = await fetchBase({ path: "/festivals", query: { ...arg, page, limit: 100 } });
          if (r.error) return { error: r.error };
          const data = r.data as Page<Festival>;
          items.push(...data.items);
          if (!data.hasMore) return { data: items };
        }
      },
      providesTags: ["Festival"],
    }),
    createFestival: b.mutation<Festival, FestivalInput>({
      query: (body) => ({ path: "/festivals", method: "POST", body }),
      invalidatesTags: ["Festival"],
    }),
    updateFestival: b.mutation<Festival, { id: string; changes: Partial<Omit<FestivalInput, "id">> }>({
      query: ({ id, changes }) => ({ path: `/festivals/${encodeURIComponent(id)}`, method: "PATCH", body: changes }),
      invalidatesTags: ["Festival"],
    }),
    deleteFestival: b.mutation<null, string>({
      query: (id) => ({ path: `/festivals/${encodeURIComponent(id)}`, method: "DELETE" }),
      invalidatesTags: ["Festival"],
    }),

    categories: b.query<StatusCategory[], void>({ query: () => ({ path: "/status/categories" }) }),
    posts: b.query<Page<StatusPost>, PostFilter>({
      query: (q) => ({ path: "/status/posts", query: { ...q, limit: POSTS_PER_PAGE } }),
      providesTags: ["Post"],
    }),
    createPost: b.mutation<StatusPost, StatusPostInput>({
      query: (body) => ({ path: "/status/posts", method: "POST", body }),
      invalidatesTags: ["Post"],
    }),
    updatePost: b.mutation<StatusPost, { id: string; changes: Partial<StatusPostInput> }>({
      query: ({ id, changes }) => ({ path: `/status/posts/${id}`, method: "PATCH", body: changes }),
      invalidatesTags: ["Post"],
    }),
    deletePost: b.mutation<null, string>({
      query: (id) => ({ path: `/status/posts/${id}`, method: "DELETE" }),
      invalidatesTags: ["Post"],
    }),

    sendNotification: b.mutation<SentNotification, NotificationInput>({
      query: (body) => ({ path: "/notifications", method: "POST", body }),
    }),
    deleteNotification: b.mutation<null, string>({
      query: (id) => ({ path: `/notifications/${id}`, method: "DELETE" }),
    }),

    textReport: b.query<MissingReport, void>({ query: () => ({ path: "/i18n/missing" }), providesTags: ["Text"] }),
    textVersions: b.query<BundleVersion[], Lang>({
      query: (lang) => ({ path: `/i18n/${lang}/versions` }),
      providesTags: ["Text"],
    }),
    /**
     * The newest text of a language. Asked for by number: without one, the backend leaves out versions that
     * need a minimum app version, while changes are still built on top of them.
     */
    text: b.query<Bundle | null, Lang>({
      async queryFn(lang, _api, _extra, fetchBase) {
        const versions = await fetchBase({ path: `/i18n/${lang}/versions` });
        if (versions.error) return { error: versions.error };
        const current = (versions.data as BundleVersion[]).find((v) => v.isPublished);
        if (!current) return { data: null };
        const r = await fetchBase({ path: `/i18n/${lang}`, query: { version: current.version } });
        return r.error ? { error: r.error } : { data: r.data as Bundle };
      },
      providesTags: ["Text"],
    }),
    publishText: b.mutation<PublishResult, TextChange>({
      query: ({ lang, ...body }) => ({ path: `/i18n/${lang}`, method: "PATCH", body }),
      invalidatesTags: ["Text"],
    }),
    showVersion: b.mutation<unknown, { lang: Lang; version: number; show: boolean }>({
      query: ({ lang, version, show }) => ({
        path: `/i18n/${lang}/versions/${version}/${show ? "publish" : "unpublish"}`,
        method: "POST",
      }),
      invalidatesTags: ["Text"],
    }),
  }),
});

export const {
  useDeitiesQuery, useTemplesQuery,
  useFestivalsQuery, useCreateFestivalMutation, useUpdateFestivalMutation, useDeleteFestivalMutation,
  useCategoriesQuery, usePostsQuery, useCreatePostMutation, useUpdatePostMutation, useDeletePostMutation,
  useSendNotificationMutation, useDeleteNotificationMutation,
  useTextReportQuery, useTextVersionsQuery, useTextQuery, usePublishTextMutation, useShowVersionMutation,
} = api;

/** Reads the error thrown by a mutation's unwrap(). */
export const asApiError = (e: unknown): ApiError =>
  e && typeof e === "object" && "status" in e && "message" in e
    ? (e as ApiError)
    : { status: 0, message: "Something went wrong. Try again." };
