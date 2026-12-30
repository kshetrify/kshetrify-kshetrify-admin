"use client";

import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { asApiError, useHighlightsQuery, useSaveHighlightMutation } from "@/api";
import type { ApiError, Highlight } from "@/api/types";
import { I18nField, ImageField, TextField } from "@/components/form";
import { useToast } from "@/components/Toast";
import { Button, Dialog, Empty, ErrorNote, Field, IconButton, Loading, PageTitle } from "@/components/ui";
import { SCREENS } from "@/features/notifications/kinds";
import { longDate, relativeDay, todayIst } from "@/lib/dates";
import { fromDraft, toDraft, type TextDraft } from "@/lib/text";

type Form = { date: string; title: TextDraft; description: TextDraft; imageKey: string; link: string };

function HighlightForm({ highlight, taken, onClose }: { highlight: Highlight | null; taken: string[]; onClose: () => void }) {
  const today = todayIst();
  const form = useForm<Form>({
    defaultValues: {
      date: highlight?.date ?? (taken.includes(today) ? "" : today), title: toDraft(highlight?.title), description: toDraft(highlight?.description),
      imageKey: highlight?.imageKey ?? "", link: highlight?.link ?? "",
    },
  });
  const [save, { isLoading }] = useSaveHighlightMutation();
  const [error, setError] = useState<ApiError | null>(null);
  const toast = useToast();
  const close = () => {
    if (!form.formState.isDirty || window.confirm("Close without saving? Your changes will be lost.")) onClose();
  };

  const submit = form.handleSubmit(async (v) => {
    setError(null);
    const description = fromDraft(v.description);
    try {
      await save({
        date: v.date, title: fromDraft(v.title)!, ...(description && { description }),
        ...(v.imageKey.trim() && { imageKey: v.imageKey.trim() }), ...(v.link.trim() && { link: v.link.trim() }),
      }).unwrap();
      toast(`Saved the highlight for ${longDate(v.date)}.`);
      onClose();
    } catch (e) {
      setError(asApiError(e));
    }
  });
  const known = SCREENS.some((s) => s.path === (highlight?.link ?? ""));

  return (
    <Dialog title={highlight ? "Edit highlight" : "Add highlight"} onClose={close}>
      <FormProvider {...form}>
        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-7 overflow-y-auto px-5 py-5">
            {highlight ? <p className="text-lg font-semibold">{longDate(highlight.date)}</p> : (
              <div className="max-w-xs">
                <TextField name="date" type="date" label="Day" hint="Cannot be changed or deleted later" min="2000-01-01" rules={{
                  validate: (v: string) => !v ? "Choose the day." : !taken.includes(v) || "That day already has a highlight. Close this and edit it.",
                }} />
              </div>
            )}
            <I18nField name="title" label="Title" required max={200} />
            <I18nField name="description" label="Description" rows={3} max={1000} />
            <ImageField name="imageKey" label="Image" />
            <Field label="Tapping it opens">
              {(a) => (
                <select {...a} className="input" {...form.register("link")}>
                  {!known && <option value={highlight!.link!}>{highlight!.link}</option>}
                  {SCREENS.map((s) => <option key={s.path} value={s.path}>{s.path ? s.name : "Nothing"}</option>)}
                </select>
              )}
            </Field>
          </div>
          <div className="space-y-3 border-t border-line px-5 py-4">
            {error && <ErrorNote error={error} />}
            <div className="flex justify-end gap-2">
              <Button onClick={close}>Cancel</Button>
              <Button type="submit" look="primary" busy={isLoading}>{highlight ? "Save changes" : "Add highlight"}</Button>
            </div>
          </div>
        </form>
      </FormProvider>
    </Dialog>
  );
}

export function HighlightsView() {
  const today = todayIst();
  const { data, error, refetch } = useHighlightsQuery();
  const [editing, setEditing] = useState<Highlight | "new" | null>(null);
  // until a new one is due, the server keeps giving the latest
  const current = data?.find((h) => h.date <= today)?.date;

  return (
    <>
      <PageTitle title="Daily highlights" actions={<Button look="primary" disabled={!data} onClick={() => setEditing("new")}><Plus className="size-5" aria-hidden /> Add highlight</Button>}>
        Today’s vishesham for the app’s Home screen, one for each day.
      </PageTitle>
      <p className="mb-6 max-w-[75ch] rounded-md bg-brass-soft px-4 py-3 text-brass-ink">
        The mobile app does not show these yet. You can prepare them here, and they will appear once the app’s Home screen loads them from the server.
      </p>
      {error && !data ? <ErrorNote error={asApiError(error)} onRetry={refetch} />
        : !data ? <Loading />
        : !data.length ? <Empty title="No highlights yet">Add one for today to start.</Empty>
        : (
          <ul className="divide-y divide-line rounded-lg border border-line bg-white">
            {data.map((h) => (
              <li key={h.date} className="grid grid-cols-[1fr_auto] items-center gap-x-4 px-4 py-3 md:grid-cols-[15rem_1fr_auto]">
                <p className="col-span-2 md:col-span-1">
                  <span className="block font-medium">{longDate(h.date)}</span>
                  <span className="block text-sm text-muted">{h.date === current ? (h.date === today ? "Today" : "Still used today") : relativeDay(h.date, today)}</span>
                </p>
                <div className="min-w-0">
                  <p className="font-semibold">{h.title.en}</p>
                  <p lang="ml" className="text-muted">{h.title.ml}</p>
                </div>
                <IconButton label={`Edit highlight for ${longDate(h.date)}`} onClick={() => setEditing(h)}><Pencil aria-hidden /></IconButton>
              </li>
            ))}
          </ul>
        )}
      {data?.length === 30 && <p className="mt-3 text-sm text-muted">The server lists the 30 latest days.</p>}
      {editing && <HighlightForm highlight={editing === "new" ? null : editing} taken={data?.map((h) => h.date) ?? []} onClose={() => setEditing(null)} />}
    </>
  );
}
