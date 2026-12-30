"use client";

import clsx from "clsx";
import { Plus } from "lucide-react";
import { useState } from "react";
import { FormProvider, useFieldArray, useForm, useFormContext } from "react-hook-form";
import { asApiError, useLegalDocumentQuery, usePublishLegalMutation } from "@/api";
import type { ApiError, DocLang, LegalDocument, LegalInput, LegalText } from "@/api/types";
import { RowTools, TextField } from "@/components/form";
import { useToast } from "@/components/Toast";
import { Button, Confirm, Dialog, ErrorNote, Field, Loading, Segments } from "@/components/ui";
import { longDate, todayIst } from "@/lib/dates";
import { slugify } from "@/lib/text";

type TextForm = { title: string; sections: { heading: string; text: string }[] };
type Form = { effectiveDate: string; consent: "same" | "yes" | "no"; en: TextForm; ml: TextForm };

const EMPTY: TextForm = { title: "", sections: [{ heading: "", text: "" }] };
const toForm = (d: LegalText): TextForm => ({ title: d.title, sections: d.sections.map((s) => ({ heading: s.heading ?? "", text: s.paragraphs.join("\n\n") })) });
const paragraphs = (text: string) => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
const toText = (f: TextForm): LegalText => ({
  title: f.title.trim(),
  sections: f.sections.map((s) => ({ ...(s.heading.trim() && { heading: s.heading.trim() }), paragraphs: paragraphs(s.text) })),
});
const isEmpty = (f: TextForm) => !f.title.trim() && f.sections.every((s) => !s.heading.trim() && !s.text.trim());

/** Title and sections in one language. Malayalam may be left empty as a whole, but not half done. */
function TextEditor({ lang }: { lang: DocLang }) {
  const { control, getValues } = useFormContext<Form>();
  const { fields, append, remove, move } = useFieldArray({ control, name: `${lang}.sections` });
  const skip = () => lang === "ml" && isEmpty(getValues("ml"));
  return (
    <div className="space-y-6">
      <TextField name={`${lang}.title`} label="Title" lang={lang} max={200} rules={{ validate: (v: string) => !!v.trim() || skip() || "Add the title." }} />
      {fields.map((f, i) => (
        <fieldset key={f.id} className="rounded-md border border-line p-4">
          <legend className="sr-only">Section {i + 1}</legend>
          <div className="mb-2 flex items-center justify-between">
            <span aria-hidden className="font-semibold">Section {i + 1}</span>
            {fields.length > 1 && <RowTools what={`section ${i + 1}`} first={i === 0} onUp={() => move(i, i - 1)} onRemove={() => remove(i)} />}
          </div>
          <div className="space-y-4">
            <TextField name={`${lang}.sections.${i}.heading`} label="Heading" lang={lang} optional max={200} />
            <TextField name={`${lang}.sections.${i}.text`} label="Text" lang={lang} rows={6} hint="Leave an empty line between paragraphs" rules={{
              validate: (v: string) => {
                const p = paragraphs(v);
                if (!p.length) return skip() || "Add the text, or remove this section.";
                if (p.length > 50) return "Use 50 paragraphs or fewer in a section.";
                return p.every((x) => x.length <= 4000) || "One paragraph is over 4,000 characters. Split it with an empty line.";
              },
            }} />
          </div>
        </fieldset>
      ))}
      {fields.length < 50 && <Button onClick={() => append({ heading: "", text: "" })}><Plus className="size-5" aria-hidden /> Add section</Button>}
    </div>
  );
}

function Editor({ current, onClose }: { current: { en: LegalDocument; ml: LegalDocument } | null; onClose: () => void }) {
  // the backend answers in English when there is no Malayalam
  const hasMl = !!current && JSON.stringify([current.ml.title, current.ml.sections]) !== JSON.stringify([current.en.title, current.en.sections]);
  const form = useForm<Form>({
    defaultValues: {
      effectiveDate: todayIst(), consent: current ? "same" : "no",
      en: current ? toForm(current.en) : EMPTY, ml: hasMl ? toForm(current!.ml) : EMPTY,
    },
  });
  const { errors, isDirty } = form.formState;
  const [lang, setLang] = useState<DocLang>("en");
  const [ready, setReady] = useState<LegalInput | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [publish, { isLoading }] = usePublishLegalMutation();
  const toast = useToast();
  const version = (current?.en.version ?? 0) + 1;

  const close = () => {
    if (!isDirty || window.confirm("Close without publishing? Your changes will be lost.")) onClose();
  };

  const review = form.handleSubmit(
    (v) => {
      setError(null);
      const en = toText(v.en);
      setReady({
        slug: current?.en.slug ?? slugify(en.title), version, effectiveDate: v.effectiveDate, en,
        ...(!isEmpty(v.ml) && { ml: toText(v.ml) }),
        ...(v.consent !== "same" && { requiresConsent: v.consent === "yes" }),
      });
    },
    (bad) => {
      // show the language that has the problem
      if (bad.en && lang !== "en") setLang("en");
      else if (!bad.en && bad.ml && lang !== "ml") setLang("ml");
    },
  );

  async function confirm(input: LegalInput) {
    setError(null);
    try {
      await publish(input).unwrap();
      toast(`Published ${input.en.title}, version ${input.version}.`);
      onClose();
    } catch (e) {
      const err = asApiError(e);
      setError(err.code === "version-not-new" ? { ...err, message: "A newer version, or another document with this name, is already published. Copy your text, close this and open the document again." } : err);
    }
  }

  return (
    <Dialog title={current ? `New version of ${current.en.title}` : "Add document"} onClose={close}>
    <FormProvider {...form}>
      <form onSubmit={review} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField name="effectiveDate" type="date" label="Effective date" hint="Shown with the text" rules={{ validate: (v: string) => !!v || "Choose the date." }} />
            <Field label="Ask people to accept this" hint={current ? "The server does not say what it is set to now" : undefined}>
              {(a) => (
                <select {...a} className="input" {...form.register("consent")}>
                  {current && <option value="same">Leave as it is</option>}
                  <option value="yes">Yes, everyone must accept</option>
                  <option value="no">No</option>
                </select>
              )}
            </Field>
          </div>
          <Segments label="Language" value={lang} onChange={setLang} options={[
            { value: "en", label: `English${errors.en ? " (to fix)" : ""}` },
            { value: "ml", label: `Malayalam${errors.ml ? " (to fix)" : ""}` },
          ]} />
          {/* both stay on the page, so neither loses what was typed */}
          <div className={clsx(lang !== "en" && "hidden")}><TextEditor lang="en" /></div>
          <div className={clsx(lang !== "ml" && "hidden")}>
            <p className="mb-4 text-muted">Leave all of this empty to show the English text to everyone.</p>
            <TextEditor lang="ml" />
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-line px-5 py-4">
          <Button onClick={close}>Cancel</Button>
          <Button type="submit" look="primary">Review version {version}</Button>
        </div>
      </form>
      {ready && (
        <Confirm title={`Publish ${ready.en.title}?`} action={`Publish version ${ready.version}`} busy={isLoading} onConfirm={() => confirm(ready)} onClose={() => { if (!isLoading) setReady(null); }}>
          <p>It appears in the app straight away{ready.effectiveDate > todayIst() ? `, even though its effective date is ${longDate(ready.effectiveDate)}` : ""}. A published version cannot be changed or deleted, only followed by a newer one.</p>
          {ready.requiresConsent && <p>Everyone who is signed in will be asked to accept it.</p>}
          {!ready.ml && <p>There is no Malayalam text, so Malayalam users will see the English.</p>}
          {error && <ErrorNote error={error} />}
        </Confirm>
      )}
    </FormProvider>
    </Dialog>
  );
}

/** slug = null writes a new document. */
export function LegalForm({ slug, onClose }: { slug: string | null; onClose: () => void }) {
  // always the newest text: the next version is written on top of it
  const options = { skip: !slug, refetchOnMountOrArgChange: true };
  const en = useLegalDocumentQuery({ slug: slug ?? "", lang: "en" }, options);
  const ml = useLegalDocumentQuery({ slug: slug ?? "", lang: "ml" }, options);
  const [current, setCurrent] = useState<{ en: LegalDocument; ml: LegalDocument } | null>(null);
  if (slug && !current && en.data && ml.data && !en.isFetching && !ml.isFetching) setCurrent({ en: en.data, ml: ml.data });
  const failed = en.error ?? ml.error;
  if (!slug || current) return <Editor current={current} onClose={onClose} />;
  return (
    <Dialog title="New version" onClose={onClose}>
      <div className="p-5">{failed ? <ErrorNote error={asApiError(failed)} onRetry={() => { en.refetch(); ml.refetch(); }} /> : <Loading />}</div>
    </Dialog>
  );
}
