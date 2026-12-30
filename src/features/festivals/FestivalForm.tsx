"use client";

import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { asApiError, useCreateFestivalMutation, useDeitiesQuery, useTemplesQuery, useUpdateFestivalMutation } from "@/api";
import type { ApiError, Festival, FestivalInput } from "@/api/types";
import { I18nField, ImageField } from "@/components/form";
import { useToast } from "@/components/Toast";
import { Button, Check, Dialog, ErrorNote, Field } from "@/components/ui";
import { fromDraft, slugify, toDraft, type TextDraft } from "@/lib/text";

type Form = {
  name: TextDraft; date: string; timeLabel: TextDraft; observance: TextDraft; about: TextDraft; significance: TextDraft;
  imageKey: string; heroImageKey: string; deityId: string; templeId: string; isMajor: boolean; hasDetails: boolean;
};

const toForm = (f: Festival | null, date: string): Form => ({
  name: toDraft(f?.name), date: f?.date ?? date, timeLabel: toDraft(f?.timeLabel), observance: toDraft(f?.observance),
  about: toDraft(f?.about), significance: toDraft(f?.significance), imageKey: f?.imageKey ?? "", heroImageKey: f?.heroImageKey ?? "",
  deityId: f?.deityId ?? "", templeId: f?.templeId ?? "", isMajor: f?.isMajor ?? false, hasDetails: f?.hasDetails ?? false,
});

const toInput = (v: Form): Omit<FestivalInput, "id"> => ({
  name: fromDraft(v.name)!, date: v.date, timeLabel: fromDraft(v.timeLabel), observance: fromDraft(v.observance),
  about: fromDraft(v.about), significance: fromDraft(v.significance), imageKey: v.imageKey.trim() || null,
  heroImageKey: v.heroImageKey.trim() || null, deityId: v.deityId || null, templeId: v.templeId || null,
  isMajor: v.isMajor, hasDetails: v.hasDetails,
});

/** festival = null adds a new one. */
export function FestivalForm({ festival, date = "", onClose }: { festival: Festival | null; date?: string; onClose: () => void }) {
  const form = useForm<Form>({ defaultValues: toForm(festival, date) });
  const { register, handleSubmit, formState: { errors, dirtyFields, isDirty } } = form;
  const deities = useDeitiesQuery();
  const temples = useTemplesQuery();
  const [create, creating] = useCreateFestivalMutation();
  const [update, updating] = useUpdateFestivalMutation();
  const [error, setError] = useState<ApiError | null>(null);
  const toast = useToast();

  const close = () => {
    if (!isDirty || window.confirm("Close without saving? Your changes will be lost.")) onClose();
  };

  const save = handleSubmit(async (values) => {
    setError(null);
    const input = toInput(values);
    try {
      if (festival) {
        // only what was changed, so an edit made elsewhere meanwhile is not undone
        const changes = Object.fromEntries(Object.entries(input).filter(([k]) => dirtyFields[k as keyof Form]));
        if (Object.keys(changes).length) await update({ id: festival.id, changes }).unwrap();
        toast(`Saved ${input.name.en}.`);
      } else {
        await create({ id: `${slugify(input.name.en) || "festival"}-${input.date.slice(0, 4)}`, ...input }).unwrap();
        toast(`Added ${input.name.en}.`);
      }
      onClose();
    } catch (e) {
      const err = asApiError(e);
      setError(err.code === "duplicate" ? { ...err, message: "This festival is already in the list for that year. Edit that one, or use a different English name." } : err);
    }
  });

  return (
    <Dialog title={festival ? "Edit festival" : "Add festival"} onClose={close}>
      <FormProvider {...form}>
        <form onSubmit={save} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-7 overflow-y-auto px-5 py-5">
            <I18nField name="name" label="Name" required max={200} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Date" error={errors.date?.message}>
                {(a) => <input {...a} type="date" className="input" min="2000-01-01" max="2100-12-31" {...register("date", { required: "Choose the date." })} />}
              </Field>
              <div className="self-end pb-1">
                <Check label="Major festival" hint="Stands out on the calendar" {...register("isMajor")} />
              </div>
              <Field label="Deity" optional>
                {(a) => (
                  // remounted when the list arrives, so the saved choice is selected
                  <select {...a} key={deities.data ? "ready" : "loading"} className="input" {...register("deityId")}>
                    <option value="">None</option>
                    {deities.data?.map((d) => <option key={d.id} value={d.id}>{d.name.en}</option>)}
                  </select>
                )}
              </Field>
              <Field label="Temple" optional>
                {(a) => (
                  <select {...a} key={temples.data ? "ready" : "loading"} className="input" {...register("templeId")}>
                    <option value="">None</option>
                    {temples.data?.map((t) => <option key={t.id} value={t.id}>{t.name.en}</option>)}
                  </select>
                )}
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <ImageField name="imageKey" label="List image" />
              <ImageField name="heroImageKey" label="Large image" />
            </div>
            <div className="space-y-7 border-t border-line pt-6">
              <Check label="Has a details page" hint="Lets people open the festival in the app to read more" {...register("hasDetails")} />
              <I18nField name="timeLabel" label="Time" hint="For example, 6:30 pm" max={200} />
              <I18nField name="observance" label="Observance" hint="One line on what happens that day" max={500} />
              <I18nField name="about" label="About" rows={4} />
              <I18nField name="significance" label="Significance" rows={4} />
            </div>
          </div>
          <div className="space-y-3 border-t border-line px-5 py-4">
            {error && <ErrorNote error={error} />}
            <div className="flex justify-end gap-2">
              <Button onClick={close}>Cancel</Button>
              <Button type="submit" look="primary" busy={creating.isLoading || updating.isLoading}>{festival ? "Save changes" : "Add festival"}</Button>
            </div>
          </div>
        </form>
      </FormProvider>
    </Dialog>
  );
}
