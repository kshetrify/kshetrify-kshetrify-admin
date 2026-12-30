"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { asApiError, usePublishTextMutation } from "@/api";
import type { ApiError, Lang } from "@/api/types";
import { useToast } from "@/components/Toast";
import { Button, Dialog, ErrorNote, Field } from "@/components/ui";
import { KEY_PATTERN, textProblem } from "@/lib/i18nRules";
import { langName } from "@/lib/text";

type Form = { key: string } & Record<Lang, string>;

/** A new piece of app text. English is published first, because the backend checks the others against it. */
export function AddText({ english, minVersions, onClose }: {
  english: Record<string, string>;
  minVersions: Partial<Record<Lang, string | null>>;
  onClose: () => void;
}) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({ defaultValues: { key: "", en: "", ml: "", hi: "", ta: "" } });
  const [publish] = usePublishTextMutation();
  const [done, setDone] = useState<Lang[]>([]);
  const [error, setError] = useState<ApiError | null>(null);
  const toast = useToast();

  const save = handleSubmit(async (v) => {
    setError(null);
    for (const lang of ["en", "ml", "hi", "ta"] as Lang[]) {
      const text = v[lang].trim();
      if (!text || done.includes(lang)) continue;
      try {
        await publish({ lang, set: { [v.key.trim()]: text }, notes: `Added ${v.key.trim()}`, ...(minVersions[lang] && { minAppVersion: minVersions[lang]! }) }).unwrap();
        setDone((d) => [...d, lang]);
      } catch (e) {
        const err = asApiError(e);
        return setError({ ...err, message: `${langName(lang)} was not published. ${err.message}` });
      }
    }
    toast(`Published ${v.key.trim()}.`);
    onClose();
  });

  return (
    <Dialog title="Add text" onClose={onClose}>
      <form onSubmit={save} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <p className="text-muted">The app shows a new text only once its code uses the key, so agree the key with whoever builds the app.</p>
          <Field label="Key" hint="For example, home.welcome" error={errors.key?.message}>
            {(a) => (
              <input {...a} className="input" autoComplete="off" spellCheck={false} disabled={done.length > 0} {...register("key", {
                validate: (v) => {
                  const k = v.trim();
                  if (!k) return "Add the key.";
                  if (!KEY_PATTERN.test(k) || k.length > 120) return "Use letters, numbers, dots, dashes and underscores, like home.welcome.";
                  return k in english && !done.length ? "This key already exists. Close this and search for it." : true;
                },
              })} />
            )}
          </Field>
          {(["en", "ml", "hi", "ta"] as Lang[]).map((lang) => (
            <Field key={lang} label={langName(lang)} optional={lang !== "en"} hint={done.includes(lang) ? "Published" : undefined} error={errors[lang]?.message}>
              {(a) => (
                <textarea {...a} lang={lang} rows={2} className="input" disabled={done.includes(lang)} {...register(lang, {
                  validate: (v, all) => (!v.trim() ? lang !== "en" || "Add the English text." : (textProblem(all.en, v) ?? true)),
                })} />
              )}
            </Field>
          ))}
          {error && <ErrorNote error={error} />}
        </div>
        <div className="flex justify-end gap-2 border-t border-line px-5 py-4">
          <Button onClick={onClose}>{done.length ? "Close" : "Cancel"}</Button>
          <Button type="submit" look="primary" busy={isSubmitting}>Publish text</Button>
        </div>
      </form>
    </Dialog>
  );
}
