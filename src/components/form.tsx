"use client";

import { ArrowUp, Trash2 } from "lucide-react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { useFormContext, type FieldError, type RegisterOptions } from "react-hook-form";
import { LANGS } from "@/lib/text";
import type { Lang } from "@/api/types";
import { Field, IconButton } from "./ui";

/** Reads a field error by path, e.g. "name.ml". */
export function useFieldError(name: string): string | undefined {
  const { getFieldState, formState } = useFormContext();
  return (getFieldState(name, formState).error as FieldError | undefined)?.message;
}

function LangInput({ name, lang, rows, required, max }: { name: string; lang: Lang; rows?: number; required?: boolean; max: number }) {
  const { register, getValues } = useFormContext();
  const path = `${name}.${lang}`;
  const error = useFieldError(path);
  const base = lang === "ml" || lang === "en";
  const field = register(path, {
    maxLength: { value: max, message: `Keep this under ${max} characters.` },
    validate: (v: string) => {
      if (!base || v.trim()) return true;
      const draft = getValues(name) as Record<Lang, string>;
      const started = Object.values(draft).some((s) => s.trim());
      return required || started ? `Add the ${lang === "ml" ? "Malayalam" : "English"} text.` : true;
    },
  });
  return (
    <Field label={LANGS.find((l) => l.code === lang)!.name} error={error}>
      {(a) => (rows ? <textarea {...a} {...field} lang={lang} rows={rows} className="input" /> : <input {...a} {...field} lang={lang} className="input" />)}
    </Field>
  );
}

/** One piece of content: Malayalam and English side by side, Hindi and Tamil when wanted. */
export function I18nField({ name, label, hint, rows, required, max = 5000 }: {
  name: string;
  label: string;
  hint?: string;
  rows?: number;
  required?: boolean;
  max?: number;
}) {
  const { getValues } = useFormContext();
  const started = !!(getValues(`${name}.hi`) || getValues(`${name}.ta`));
  return (
    <fieldset>
      <legend className="text-lg font-semibold">
        {label}
        {!required && <span className="text-base font-normal text-muted"> (optional)</span>}
      </legend>
      {hint && <p className="text-sm text-muted">{hint}</p>}
      <div className="mt-2 grid gap-4 sm:grid-cols-2">
        <LangInput name={name} lang="ml" rows={rows} required={required} max={max} />
        <LangInput name={name} lang="en" rows={rows} required={required} max={max} />
      </div>
      <details className="mt-3" open={started}>
        <summary className="w-fit text-sm font-medium text-leaf underline underline-offset-2">Hindi and Tamil</summary>
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <LangInput name={name} lang="hi" rows={rows} max={max} />
          <LangInput name={name} lang="ta" rows={rows} max={max} />
        </div>
      </details>
    </fieldset>
  );
}

export const isUrl = (s: string) => /^https?:\/\//i.test(s);

/** An image the backend already has, by name, or any image by web address. */
export function ImageField({ name, label, maxUrl = 120 }: { name: string; label: string; maxUrl?: number }) {
  const { register } = useFormContext();
  const error = useFieldError(name);
  return (
    <Field label={label} optional error={error} hint="A web address (https://…), or the name of an image already in the app’s storage.">
      {(a) => (
        <input
          {...a}
          {...register(name, {
            validate: (v: string) => {
              const s = v.trim();
              if (/^http:/i.test(s)) return "Use an https:// address. Phones block plain http images.";
              const max = isUrl(s) ? maxUrl : 120;
              return s.length <= max || `The server accepts up to ${max} characters here. Use a shorter one.`;
            },
          })}
          className="input"
          autoComplete="off"
        />
      )}
    </Field>
  );
}

/** A single line, or several with rows. Lengths are checked here so the message can say what to do. */
export function TextField({ name, label, hint, optional, rows, max, rules, ...rest }: {
  name: string;
  label: string;
  hint?: ReactNode;
  optional?: boolean;
  rows?: number;
  max?: number;
  rules?: RegisterOptions;
} & Pick<InputHTMLAttributes<HTMLInputElement>, "type" | "lang" | "inputMode" | "placeholder" | "autoComplete" | "min" | "max" | "disabled">) {
  const { register } = useFormContext();
  const error = useFieldError(name);
  const field = register(name, {
    ...(!optional && { validate: (v: string) => !!String(v).trim() || `Add the ${label.toLowerCase()}.` }),
    ...(max && { maxLength: { value: max, message: `Keep this under ${max} characters.` } }),
    ...rules,
  });
  return (
    <Field label={label} hint={hint} optional={optional} error={error}>
      {(a) => (rows ? <textarea {...a} {...field} lang={rest.lang} rows={rows} className="input" /> : <input {...rest} {...a} {...field} className="input" />)}
    </Field>
  );
}

/** Move up and remove, for one entry of a list. */
export function RowTools({ what, first, onUp, onRemove }: { what: string; first: boolean; onUp: () => void; onRemove: () => void }) {
  return (
    <span className="flex">
      {!first && <IconButton label={`Move ${what} up`} onClick={onUp}><ArrowUp aria-hidden /></IconButton>}
      <IconButton label={`Remove ${what}`} onClick={onRemove}><Trash2 aria-hidden /></IconButton>
    </span>
  );
}

/** The fields whose value differs, so an edit made elsewhere meanwhile is not undone. */
export function changedFields<T extends object>(before: T, after: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(after).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(before[k as keyof T])),
  ) as Partial<T>;
}
