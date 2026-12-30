import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { SentNotification, StatusPost, Temple } from "@/api/types";

/*
 * The backend saves hidden and scheduled posts, hidden temples and sent notifications, but has no address that
 * lists them for an admin. The panel keeps its own copy in this browser so they can still be found, edited and deleted.
 * Remove this once the backend can list them (see "Backend gaps" in the README).
 */
export type Shelf = { posts: StatusPost[]; sent: SentNotification[]; temples: Temple[] };
const empty: Shelf = { posts: [], sent: [], temples: [] };

const isHidden = (p: StatusPost) => !p.isPublished || Date.parse(p.publishedAt) > Date.now();

const shelf = createSlice({
  name: "shelf",
  initialState: empty,
  reducers: {
    loaded: (_s, a: PayloadAction<Shelf>) => a.payload,
    /** After every save: keep the post while the app cannot see it, drop it once it can. */
    postSaved(s, { payload }: PayloadAction<StatusPost>) {
      s.posts = s.posts.filter((p) => p.id !== payload.id);
      if (isHidden(payload)) s.posts.unshift(payload);
    },
    postGone(s, { payload }: PayloadAction<string>) {
      s.posts = s.posts.filter((p) => p.id !== payload);
    },
    templeSaved(s, { payload }: PayloadAction<Temple>) {
      s.temples = s.temples.filter((t) => t.id !== payload.id);
      if (!payload.isActive) s.temples.unshift(payload);
    },
    templeGone(s, { payload }: PayloadAction<string>) {
      s.temples = s.temples.filter((t) => t.id !== payload);
    },
    notificationSent(s, { payload }: PayloadAction<SentNotification>) {
      s.sent.unshift(payload);
      s.sent = s.sent.slice(0, 200);
    },
    notificationGone(s, { payload }: PayloadAction<string>) {
      s.sent = s.sent.filter((n) => n.id !== payload);
    },
  },
});

export const { loaded, postSaved, postGone, templeSaved, templeGone, notificationSent, notificationGone } = shelf.actions;
export default shelf.reducer;

export const readShelf = (key: string): Shelf => {
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(key) ?? "{}") };
  } catch {
    return empty;
  }
};
