"use client";

import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { FormProvider, useFieldArray, useForm, useFormContext } from "react-hook-form";
import { asApiError, useHelpQuery, useSaveHelpMutation } from "@/api";
import type { ApiError, DocLang, Help } from "@/api/types";
import { RowTools, TextField } from "@/components/form";
import { useToast } from "@/components/Toast";
import { Button, ErrorNote, Loading, Segments } from "@/components/ui";

type Form = { topLine: string; replyWithin: string; faq: Help["faq"] };

function Topic({ index, lang, first, onUp, onRemove }: { index: number; lang: DocLang; first: boolean; onUp: () => void; onRemove: () => void }) {
  const { control } = useFormContext<Form>();
  const items = useFieldArray({ control, name: `faq.${index}.items` });
  return (
    <fieldset className="rounded-lg border border-line bg-white p-5">
      <legend className="sr-only">Topic {index + 1}</legend>
      <div className="flex items-start gap-2">
        <div className="flex-1"><TextField name={`faq.${index}.topic`} label="Topic" lang={lang} max={80} /></div>
        <RowTools what={`topic ${index + 1}`} first={first} onUp={onUp} onRemove={onRemove} />
      </div>
      <ul className="mt-5 space-y-5">
        {items.fields.map((f, i) => (
          <li key={f.id} className="flex items-start gap-2 border-t border-line pt-5">
            <div className="flex-1 space-y-4">
              <TextField name={`faq.${index}.items.${i}.q`} label="Question" lang={lang} max={300} />
              <TextField name={`faq.${index}.items.${i}.a`} label="Answer" lang={lang} rows={3} max={2000} />
            </div>
            <RowTools what={`question ${i + 1}`} first={i === 0} onUp={() => items.move(i, i - 1)} onRemove={() => items.remove(i)} />
          </li>
        ))}
      </ul>
      {items.fields.length < 50 && <Button className="mt-5" onClick={() => items.append({ q: "", a: "" })}><Plus className="size-5" aria-hidden /> Add question</Button>}
    </fieldset>
  );
}

function HelpForm({ lang, help, onDirty }: { lang: DocLang; help: Help; onDirty: (dirty: boolean) => void }) {
  const form = useForm<Form>({ defaultValues: { topLine: help.contact.topLine, replyWithin: help.contact.replyWithin, faq: help.faq } });
  const topics = useFieldArray({ control: form.control, name: "faq" });
  const [save, { isLoading }] = useSaveHelpMutation();
  const [error, setError] = useState<ApiError | null>(null);
  const toast = useToast();
  const { isDirty } = form.formState;
  useEffect(() => onDirty(isDirty), [isDirty, onDirty]);

  const submit = form.handleSubmit(async (v) => {
    setError(null);
    try {
      await save({
        lang, contact: { topLine: v.topLine.trim(), replyWithin: v.replyWithin.trim() },
        faq: v.faq.map((g) => ({ topic: g.topic.trim(), items: g.items.map((x) => ({ q: x.q.trim(), a: x.a.trim() })) })),
      }).unwrap();
      form.reset(v);
      toast(`Saved the ${lang === "ml" ? "Malayalam" : "English"} help page.`);
    } catch (e) {
      setError(asApiError(e));
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="space-y-6">
        <fieldset className="rounded-lg border border-line bg-white p-5">
          <legend className="float-left mb-3 text-lg font-semibold">Contact</legend>
          <div className="clear-both grid gap-4 md:grid-cols-2">
            <TextField name="topLine" label="Opening line" lang={lang} max={300} />
            <TextField name="replyWithin" label="Reply time" lang={lang} max={80} hint="For example, 2 working days" />
          </div>
          <p className="mt-4 text-muted">Support address: {help.contact.email || "not set"}. It is set on the server.</p>
        </fieldset>
        {topics.fields.map((f, i) => (
          <Topic key={f.id} index={i} lang={lang} first={i === 0} onUp={() => topics.move(i, i - 1)} onRemove={() => { if (window.confirm("Remove this topic and its questions?")) topics.remove(i); }} />
        ))}
        {error && <ErrorNote error={error} />}
        <div className="flex flex-wrap gap-3">
          {topics.fields.length < 30 && <Button onClick={() => topics.append({ topic: "", items: [{ q: "", a: "" }] })}><Plus className="size-5" aria-hidden /> Add topic</Button>}
          <Button type="submit" look="primary" busy={isLoading}>Save help page</Button>
        </div>
      </form>
    </FormProvider>
  );
}

export function HelpEditor({ dirty, onDirty }: { dirty: boolean; onDirty: (dirty: boolean) => void }) {
  const [lang, setLang] = useState<DocLang>("ml");
  const { currentData, error, refetch } = useHelpQuery(lang);
  const english = useHelpQuery("en");
  // the backend answers in English when there is no Malayalam
  const borrowed = lang === "ml" && !!currentData?.faq.length && JSON.stringify(currentData) === JSON.stringify(english.data);

  function choose(next: DocLang) {
    if (next === lang || (dirty && !window.confirm("Leave without saving? Your changes will be lost."))) return;
    onDirty(false);
    setLang(next);
  }

  return (
    <div className="space-y-5">
      <Segments label="Language" value={lang} onChange={choose} options={[{ value: "ml", label: "Malayalam" }, { value: "en", label: "English" }]} />
      {borrowed && <p className="rounded-md bg-brass-soft px-4 py-3 text-brass-ink">There is no Malayalam help page yet, so people see this English one. Translate it here and save.</p>}
      {error && !currentData ? <ErrorNote error={asApiError(error)} onRetry={refetch} /> : !currentData ? <Loading /> : <HelpForm key={lang} lang={lang} help={currentData} onDirty={onDirty} />}
    </div>
  );
}
