"use client";

import { useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { useDispatch } from "react-redux";
import { asApiError, useCategoriesQuery, useCreatePostMutation, useDeitiesQuery, useUpdatePostMutation } from "@/api";
import type { ApiError, StatusPost, StatusPostInput } from "@/api/types";
import { I18nField, ImageField, isUrl } from "@/components/form";
import { useToast } from "@/components/Toast";
import { Button, Dialog, ErrorNote, Field } from "@/components/ui";
import { fromInput, isToCome, toInput } from "@/lib/dates";
import { fromDraft, toDraft, type TextDraft } from "@/lib/text";
import { postGone, postSaved } from "@/store/shelf";

type Show = "live" | "scheduled" | "hidden";
type Form = { categoryId: string; deityId: string; tag: TextDraft; caption: TextDraft; image: string; show: Show; at: string };

const showOf = (p: StatusPost | null): Show =>
  !p ? "live" : !p.isPublished ? "hidden" : isToCome(p.publishedAt) ? "scheduled" : "live";

const toForm = (p: StatusPost | null, day?: string): Form => ({
  categoryId: p?.categoryId ?? "", deityId: p?.deityId ?? "", tag: toDraft(p?.tag), caption: toDraft(p?.caption),
  // with an image name, the address is only worked out from it
  image: p?.imageKey ?? p?.imageUrl ?? "",
  show: day ? "scheduled" : showOf(p),
  at: day ? `${day}T06:00` : showOf(p) === "scheduled" ? toInput(p!.publishedAt) : "",
});

/** post = null adds a new one. */
export function PostForm({ post, day, onClose }: { post: StatusPost | null; day?: string; onClose: () => void }) {
  const form = useForm<Form>({ defaultValues: toForm(post, day) });
  const { register, handleSubmit, control, formState: { errors, dirtyFields, isDirty } } = form;
  const show = useWatch({ control, name: "show" });
  const categories = useCategoriesQuery();
  const deities = useDeitiesQuery();
  const [create, creating] = useCreatePostMutation();
  const [update, updating] = useUpdatePostMutation();
  const [error, setError] = useState<ApiError | null>(null);
  const dispatch = useDispatch();
  const toast = useToast();

  const close = () => {
    if (!isDirty || window.confirm("Close without saving? Your changes will be lost.")) onClose();
  };

  const save = handleSubmit(async (v) => {
    setError(null);
    const image = v.image.trim();
    const all: StatusPostInput = {
      categoryId: v.categoryId, deityId: v.deityId || null, tag: fromDraft(v.tag)!, caption: fromDraft(v.caption)!,
      imageUrl: isUrl(image) ? image : null, imageKey: image && !isUrl(image) ? image : null,
    };
    const timing: Partial<StatusPostInput> =
      v.show === "hidden" ? { isPublished: false }
      : v.show === "scheduled" ? { isPublished: true, publishedAt: fromInput(v.at) }
      : { isPublished: true, publishedAt: new Date().toISOString() };
    try {
      let saved: StatusPost;
      if (post) {
        const changes: Partial<StatusPostInput> = {
          ...(dirtyFields.categoryId && { categoryId: all.categoryId }),
          ...(dirtyFields.deityId && { deityId: all.deityId }),
          ...(dirtyFields.tag && { tag: all.tag }),
          ...(dirtyFields.caption && { caption: all.caption }),
          ...(dirtyFields.image && { imageUrl: all.imageUrl, imageKey: all.imageKey }),
          ...((dirtyFields.show || dirtyFields.at) && timing),
        };
        if (!Object.keys(changes).length) return onClose();
        saved = await update({ id: post.id, changes }).unwrap();
      } else {
        saved = await create({ ...all, ...timing }).unwrap();
      }
      dispatch(postSaved(saved));
      toast(v.show === "hidden" ? "Saved. The post is hidden from the app." : v.show === "scheduled" ? "Saved. The post is scheduled." : "Saved. The post is in the app.");
      onClose();
    } catch (e) {
      const err = asApiError(e);
      if (post && err.status === 404) dispatch(postGone(post.id));
      setError(err.status === 404 ? { ...err, message: "This post was deleted somewhere else, so it cannot be saved." } : err);
    }
  });

  const choices: [Show, string, string][] = [
    ["live", showOf(post) === "live" && post ? "In the app" : "Publish now", "Everyone can see it"],
    ["scheduled", "Schedule", "It appears by itself at the time you choose"],
    ["hidden", "Keep hidden", "Only you can see it, here"],
  ];

  return (
    <Dialog title={post ? "Edit post" : "Add post"} onClose={close}>
      <FormProvider {...form}>
        <form onSubmit={save} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-7 overflow-y-auto px-5 py-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Category" error={errors.categoryId?.message}>
                {(a) => (
                  <select {...a} key={categories.data ? "ready" : "loading"} className="input" {...register("categoryId", { required: "Choose a category." })}>
                    <option value="">Choose…</option>
                    {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name.en}</option>)}
                  </select>
                )}
              </Field>
              <Field label="Deity" optional>
                {(a) => (
                  <select {...a} key={deities.data ? "ready" : "loading"} className="input" {...register("deityId")}>
                    <option value="">None</option>
                    {deities.data?.map((d) => <option key={d.id} value={d.id}>{d.name.en}</option>)}
                  </select>
                )}
              </Field>
            </div>
            <ImageField name="image" label="Image" maxUrl={500} />
            <I18nField name="tag" label="Tag" hint="The short title on the post" required max={80} />
            <I18nField name="caption" label="Caption" rows={3} required max={1000} />
            <fieldset>
              <legend className="text-lg font-semibold">When to show it</legend>
              <div className="mt-2 space-y-2">
                {choices.map(([value, label, hint]) => (
                  <label key={value} className="flex items-start gap-3">
                    <input type="radio" value={value} {...register("show")} className="mt-0.5 size-5 shrink-0 accent-kumkum" />
                    <span><span className="font-medium">{label}</span><span className="block text-sm text-muted">{hint}</span></span>
                  </label>
                ))}
              </div>
              {show === "scheduled" && (
                <div className="mt-3 max-w-xs">
                  <Field label="Date and time" hint="Indian time" error={errors.at?.message}>
                    {(a) => (
                      <input {...a} type="datetime-local" className="input" {...register("at", {
                        validate: (v, all) => all.show !== "scheduled" || (!!v && Date.parse(fromInput(v)) > Date.now()) || "Choose a time that is still to come.",
                      })} />
                    )}
                  </Field>
                </div>
              )}
            </fieldset>
          </div>
          <div className="space-y-3 border-t border-line px-5 py-4">
            {error && <ErrorNote error={error} />}
            {categories.error && <ErrorNote error={asApiError(categories.error)} onRetry={categories.refetch} />}
            <div className="flex justify-end gap-2">
              <Button onClick={close}>Cancel</Button>
              <Button type="submit" look="primary" busy={creating.isLoading || updating.isLoading}>{post ? "Save changes" : "Add post"}</Button>
            </div>
          </div>
        </form>
      </FormProvider>
    </Dialog>
  );
}
