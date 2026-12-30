"use client";

import { Heart, Pencil, Plus, Share2, Trash2 } from "lucide-react";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { asApiError, POSTS_PER_PAGE, useCategoriesQuery, useDeletePostMutation, usePostsQuery } from "@/api";
import type { ApiError, StatusPost } from "@/api/types";
import { useToast } from "@/components/Toast";
import { Button, Confirm, Empty, ErrorNote, IconButton, Loading, PageTitle, Segments } from "@/components/ui";
import { dateTime } from "@/lib/dates";
import { useShelf } from "@/store";
import { postGone } from "@/store/shelf";
import { PostForm } from "./PostForm";
import { PostImage } from "./PostImage";
import { waiting } from "./waiting";

type View = "latest" | "trending" | "waiting";

export function StatusView({ openOn }: { openOn?: string }) {
  const [view, setView] = useState<View>("latest");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<StatusPost | "new" | null>(openOn ? "new" : null);
  const [removing, setRemoving] = useState<StatusPost | null>(null);
  const [removeError, setRemoveError] = useState<ApiError | null>(null);
  const categories = useCategoriesQuery();
  const held = waiting(useShelf().posts);
  const live = usePostsQuery({ category: category || undefined, sort: view === "trending" ? "trending" : "latest", page }, { skip: view === "waiting" });
  const [remove, removal] = useDeletePostMutation();
  const dispatch = useDispatch();
  const toast = useToast();

  const nameOf = (id: string) => categories.data?.find((c) => c.id === id)?.name.en ?? id;
  const items = view === "waiting" ? held.filter((p) => !category || p.categoryId === category) : live.currentData?.items;
  const total = live.currentData?.total ?? 0;

  async function confirmRemove(p: StatusPost) {
    setRemoveError(null);
    try {
      await remove(p.id).unwrap();
    } catch (e) {
      const err = asApiError(e);
      if (err.status !== 404) return setRemoveError(err); // 404: already gone, which is what was wanted
    }
    dispatch(postGone(p.id));
    toast("Deleted the post.");
    setRemoving(null);
  }

  return (
    <>
      <PageTitle title="Status posts" actions={<Button look="primary" onClick={() => setEditing("new")}><Plus className="size-5" aria-hidden /> Add post</Button>}>
        Images and wishes people share from the app.
      </PageTitle>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Segments<View>
          label="Show"
          value={view}
          onChange={(v) => { setView(v); setPage(1); }}
          options={[
            { value: "latest", label: "In the app" },
            { value: "trending", label: "Most shared" },
            { value: "waiting", label: `Scheduled and hidden (${held.length})` },
          ]}
        />
        <select aria-label="Category" className="input w-auto" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
          <option value="">All categories</option>
          {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name.en}</option>)}
        </select>
      </div>

      {view === "waiting" && (
        <p className="mb-5 max-w-[75ch] text-muted">
          These are posts saved from this browser. Scheduled and hidden posts made on another computer are not listed, because the server cannot list them yet.
        </p>
      )}
      {view === "trending" && <p className="mb-5 text-muted">Posts from the last 30 days, by likes and shares.</p>}

      {view !== "waiting" && live.error && !live.currentData ? <ErrorNote error={asApiError(live.error)} onRetry={live.refetch} />
        : !items ? <Loading />
        : !items.length ? (
          <Empty title={view === "waiting" ? "Nothing scheduled or hidden" : "No posts here yet"}>
            {view === "waiting" ? "Choose “Schedule” or “Keep hidden” when you add a post." : "Add a post, or choose another category."}
          </Empty>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {items.map((p) => (
              <li key={p.id} className="flex flex-col overflow-hidden rounded-lg border border-line bg-white">
                <PostImage post={p} className="aspect-[4/3]" />
                <div className="flex flex-1 flex-col p-4">
                  <p className="text-sm text-muted">{nameOf(p.categoryId)}</p>
                  <h2 className="font-semibold">{p.tag.en}</h2>
                  <p lang="ml" className="mt-1 line-clamp-2 text-muted">{p.caption.ml}</p>
                  <p className="mt-2 text-sm">
                    {!p.isPublished ? "Hidden" : view === "waiting" ? `Appears ${dateTime(p.publishedAt)}` : dateTime(p.publishedAt)}
                  </p>
                  <div className="mt-auto flex items-center gap-4 pt-3 text-sm tabular-nums">
                    <span className="flex items-center gap-1.5"><Heart className="size-4" aria-hidden /><span className="sr-only">Likes:</span>{p.likesCount.toLocaleString("en-IN")}</span>
                    <span className="flex items-center gap-1.5"><Share2 className="size-4" aria-hidden /><span className="sr-only">Shares:</span>{p.sharesCount.toLocaleString("en-IN")}</span>
                    <span className="-mr-2 ml-auto flex">
                      <IconButton label={`Edit ${p.tag.en}`} onClick={() => setEditing(p)}><Pencil aria-hidden /></IconButton>
                      <IconButton label={`Delete ${p.tag.en}`} onClick={() => { setRemoveError(null); setRemoving(p); }}><Trash2 aria-hidden /></IconButton>
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

      {view !== "waiting" && total > POSTS_PER_PAGE && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-center gap-4">
          <Button disabled={page === 1} onClick={() => setPage(page - 1)}>Newer</Button>
          <span className="tabular-nums">Page {page} of {Math.ceil(total / POSTS_PER_PAGE)}</span>
          <Button disabled={!live.currentData?.hasMore} onClick={() => setPage(page + 1)}>Older</Button>
        </nav>
      )}

      {editing && <PostForm post={editing === "new" ? null : editing} day={openOn} onClose={() => setEditing(null)} />}
      {removing && (
        <Confirm title={`Delete ${removing.tag.en}?`} action="Delete post" busy={removal.isLoading} onConfirm={() => confirmRemove(removing)} onClose={() => setRemoving(null)}>
          <p>The post, its likes and its place in people’s favourites are removed. This cannot be undone. To take it down for now, edit it and choose “Keep hidden”.</p>
          {removeError && <ErrorNote error={removeError} />}
        </Confirm>
      )}
    </>
  );
}
