import type { StatusPost } from "@/api/types";
import { isToCome } from "@/lib/dates";

/** Kept posts the app still cannot see. A scheduled one drops out once its time has come. */
export const waiting = (posts: StatusPost[]) => posts.filter((p) => !p.isPublished || isToCome(p.publishedAt));
