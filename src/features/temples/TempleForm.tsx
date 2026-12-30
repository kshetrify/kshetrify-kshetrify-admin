"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { FormProvider, useFieldArray, useForm } from "react-hook-form";
import { useDispatch } from "react-redux";
import { asApiError, useCreateTempleMutation, useDeitiesQuery, useUpdateTempleMutation } from "@/api";
import type { ApiError, Temple, TempleInput } from "@/api/types";
import { changedFields, I18nField, ImageField, RowTools, TextField } from "@/components/form";
import { useToast } from "@/components/Toast";
import { Button, Check, Dialog, ErrorNote, Field } from "@/components/ui";
import { fromDraft, slugify, toDraft, type TextDraft } from "@/lib/text";
import { templeGone, templeSaved } from "@/store/shelf";

type Form = {
  name: TextDraft; kind: TextDraft; location: TextDraft; intro: TextDraft; timings: { text: TextDraft }[];
  district: string; deityId: string; phone: string; rating: string; ratingCount: string; lat: string; lon: string;
  imageKey: string; heroImageKey: string; videoImageKey: string; videoUrl: string; sortOrder: string;
  isFeatured: boolean; isActive: boolean;
};

const str = (v: string | number | null | undefined) => (v === null || v === undefined ? "" : String(v));
const num = (v: string) => (v.trim() ? Number(v) : null);

const toForm = (t: Temple | null, nextOrder: number): Form => ({
  name: toDraft(t?.name), kind: toDraft(t?.kind), location: toDraft(t?.location), intro: toDraft(t?.intro),
  timings: (t?.darshanTimings ?? []).map((x) => ({ text: toDraft(x) })),
  district: str(t?.district), deityId: str(t?.deityId), phone: str(t?.phone), rating: str(t?.rating), ratingCount: str(t?.ratingCount),
  lat: str(t?.lat), lon: str(t?.lon), imageKey: str(t?.imageKey), heroImageKey: str(t?.heroImageKey),
  videoImageKey: str(t?.videoImageKey), videoUrl: str(t?.videoUrl), sortOrder: str(t?.sortOrder ?? nextOrder),
  isFeatured: t?.isFeatured ?? false, isActive: t?.isActive ?? true,
});

const toInput = (v: Form): Omit<TempleInput, "id"> => ({
  name: fromDraft(v.name) ?? { ml: "", en: "" }, location: fromDraft(v.location) ?? { ml: "", en: "" },
  kind: fromDraft(v.kind), intro: fromDraft(v.intro),
  darshanTimings: v.timings.flatMap((x) => fromDraft(x.text) ?? []),
  district: v.district.trim().toLowerCase() || null, deityId: v.deityId || null, phone: v.phone.trim() || null,
  rating: num(v.rating), ratingCount: num(v.ratingCount), lat: num(v.lat), lon: num(v.lon),
  imageKey: v.imageKey.trim() || null, heroImageKey: v.heroImageKey.trim() || null, videoImageKey: v.videoImageKey.trim() || null,
  videoUrl: v.videoUrl.trim() || null, sortOrder: num(v.sortOrder) ?? 0, isFeatured: v.isFeatured, isActive: v.isActive,
});

const between = (min: number, max: number, whole = false) => (v: string) => {
  if (!v.trim()) return true;
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) return `Use a number from ${min} to ${max.toLocaleString("en-IN")}.`;
  return !whole || Number.isInteger(n) || "Use a whole number.";
};

/** temple = null adds a new one. */
export function TempleForm({ temple, nextOrder, onClose }: { temple: Temple | null; nextOrder: number; onClose: () => void }) {
  const [start] = useState(() => toForm(temple, nextOrder));
  const form = useForm<Form>({ defaultValues: start });
  const { register, control, handleSubmit, formState: { isDirty } } = form;
  const timings = useFieldArray({ control, name: "timings" });
  const deities = useDeitiesQuery();
  const [create, creating] = useCreateTempleMutation();
  const [update, updating] = useUpdateTempleMutation();
  const [error, setError] = useState<ApiError | null>(null);
  const dispatch = useDispatch();
  const toast = useToast();

  const close = () => {
    if (!isDirty || window.confirm("Close without saving? Your changes will be lost.")) onClose();
  };

  const save = handleSubmit(async (values) => {
    setError(null);
    const input = toInput(values);
    try {
      if (temple) {
        const changes = changedFields(toInput(start), input);
        if (!Object.keys(changes).length) return onClose();
        dispatch(templeSaved(await update({ id: temple.id, changes }).unwrap()));
      } else {
        dispatch(templeSaved(await create({ id: slugify(input.name.en) || "temple", ...input }).unwrap()));
      }
      toast(input.isActive ? `Saved ${input.name.en}.` : `Saved ${input.name.en}. It is hidden from the app.`);
      onClose();
    } catch (e) {
      const err = asApiError(e);
      if (temple && err.status === 404) dispatch(templeGone(temple.id));
      setError(
        err.code === "duplicate" ? { ...err, message: "A temple with this English name already exists. It may be hidden. Add the place to the name to tell them apart." }
        : err.status === 404 ? { ...err, message: "This temple was deleted somewhere else, so it cannot be saved." }
        : err,
      );
    }
  });

  return (
    <Dialog title={temple ? "Edit temple" : "Add temple"} onClose={close}>
      <FormProvider {...form}>
        <form onSubmit={save} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-7 overflow-y-auto px-5 py-5">
            <I18nField name="name" label="Name" required max={200} />
            <I18nField name="location" label="Place" hint="As shown under the name, like Thrissur, Kerala" required max={200} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Deity" optional>
                {(a) => (
                  <select {...a} key={deities.data ? "ready" : "loading"} className="input" {...register("deityId")}>
                    <option value="">None</option>
                    {deities.data?.map((d) => <option key={d.id} value={d.id}>{d.name.en}</option>)}
                  </select>
                )}
              </Field>
              <TextField name="district" label="District" optional max={40} hint="In English, like thrissur" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Check label="Show in the app" hint="Off hides it everywhere" {...register("isActive")} />
              <Check label="Featured on Home" hint="Home shows the first six" {...register("isFeatured")} />
            </div>
            <div className="max-w-40">
              <TextField name="sortOrder" label="Order" inputMode="numeric" hint="Lower comes first" rules={{ validate: (v: string) => (v.trim() ? between(0, 100000, true)(v) : "Add a number.") }} />
            </div>
            <I18nField name="kind" label="Kind of temple" hint="For example, Shiva temple" max={200} />
            <I18nField name="intro" label="Introduction" rows={4} />

            <fieldset className="border-t border-line pt-6">
              <legend className="float-left mb-2 text-lg font-semibold">Darshan times</legend>
              <div className="clear-both space-y-5">
                {timings.fields.map((f, i) => (
                  <div key={f.id} className="flex items-start gap-2">
                    <div className="flex-1"><I18nField name={`timings.${i}.text`} label={`Session ${i + 1}`} required max={100} /></div>
                    <RowTools what={`session ${i + 1}`} first={i === 0} onUp={() => timings.move(i, i - 1)} onRemove={() => timings.remove(i)} />
                  </div>
                ))}
                <Button onClick={() => timings.append({ text: toDraft() })}><Plus className="size-5" aria-hidden /> Add session</Button>
              </div>
            </fieldset>

            <div className="grid gap-4 border-t border-line pt-6 sm:grid-cols-2">
              <TextField name="phone" label="Phone" type="tel" optional max={20} />
              <TextField name="videoUrl" label="Video address" optional max={500} rules={{ validate: (v: string) => !v.trim() || /^https:\/\/[^\s.]+\.\S+$/.test(v.trim()) || "Use a full https:// address." }} />
              <TextField name="rating" label="Rating" optional inputMode="decimal" hint="Out of 5" rules={{ validate: between(0, 5) }} />
              <TextField name="ratingCount" label="Number of ratings" optional inputMode="numeric" rules={{ validate: between(0, 2_000_000_000, true) }} />
              <TextField name="lat" label="Latitude" optional inputMode="decimal" rules={{ validate: (v: string, all) => between(-90, 90)(v) !== true ? between(-90, 90)(v) : !!v.trim() === !!all.lon.trim() || "Fill both latitude and longitude, or neither." }} />
              <TextField name="lon" label="Longitude" optional inputMode="decimal" rules={{ validate: between(-180, 180), deps: ["lat"] }} />
              <ImageField name="imageKey" label="List image" />
              <ImageField name="heroImageKey" label="Large image" />
              <ImageField name="videoImageKey" label="Video cover image" />
            </div>
          </div>
          <div className="space-y-3 border-t border-line px-5 py-4">
            {error && <ErrorNote error={error} />}
            <div className="flex justify-end gap-2">
              <Button onClick={close}>Cancel</Button>
              <Button type="submit" look="primary" busy={creating.isLoading || updating.isLoading}>{temple ? "Save changes" : "Add temple"}</Button>
            </div>
          </div>
        </form>
      </FormProvider>
    </Dialog>
  );
}
