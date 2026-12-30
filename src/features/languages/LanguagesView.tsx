"use client";

import clsx from "clsx";
import { History, Plus } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { asApiError, usePublishTextMutation, useTextQuery, useTextReportQuery } from "@/api";
import type { ApiError, Lang } from "@/api/types";
import { useToast } from "@/components/Toast";
import { Button, Check, Confirm, Empty, ErrorNote, Field, Loading, PageTitle } from "@/components/ui";
import { textProblem } from "@/lib/i18nRules";
import { LANGS, langName } from "@/lib/text";
import { AddText } from "./AddText";
import { Versions } from "./Versions";

const SHOWN_AT_FIRST = 60;
const NO_TEXT: Record<string, string> = {};

export function LanguagesView({ start }: { start: Lang }) {
  const [lang, setLang] = useState<Lang>(start);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [missingOnly, setMissingOnly] = useState(false);
  const [shown, setShown] = useState(SHOWN_AT_FIRST);
  const [dialog, setDialog] = useState<"add" | "versions" | "publish" | null>(null);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<ApiError | null>(null);
  const report = useTextReportQuery();
  const english = useTextQuery("en");
  const other = useTextQuery(lang);
  const [publish, publishing] = usePublishTextMutation();
  const toast = useToast();
  const q = useDeferredValue(search.trim().toLowerCase());

  const en = english.data?.strings;
  const saved = other.currentData === undefined ? undefined : (other.currentData?.strings ?? NO_TEXT);

  const rows = useMemo(() => {
    if (!en || !saved) return [];
    return Object.keys(en).sort().filter((k) => {
      if (missingOnly && k in saved) return false;
      return !q || k.toLowerCase().includes(q) || en[k].toLowerCase().includes(q) || saved[k]?.toLowerCase().includes(q);
    });
  }, [en, saved, missingOnly, q]);

  const changed = Object.keys(edits);
  const problemWith = (key: string, text: string) => {
    if (lang === "en") return text.trim() ? null : "English is needed: other languages fall back to it.";
    return text.trim() ? textProblem(en?.[key] ?? "", text) : null;
  };
  const problems = changed.filter((k) => problemWith(k, edits[k]));

  useEffect(() => {
    if (!changed.length) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed.length]);

  function edit(key: string, text: string) {
    setEdits((e) => {
      const next = { ...e, [key]: text };
      if (text === (saved?.[key] ?? "")) delete next[key];
      return next;
    });
  }

  function choose(next: Lang) {
    if (next === lang) return;
    if (changed.length && !window.confirm(`Leave ${langName(lang)} without publishing? Your changes will be lost.`)) return;
    setLang(next);
    setEdits({});
    setError(null);
    setMissingOnly(false);
    setShown(SHOWN_AT_FIRST);
  }

  async function confirmPublish() {
    setError(null);
    const entries = Object.entries(edits);
    const set = Object.fromEntries(entries.filter(([, v]) => v.trim()).map(([k, v]) => [k, v.trim()]));
    const remove = entries.filter(([, v]) => !v.trim()).map(([k]) => k);
    // the backend forgets the minimum app version unless it is sent again
    const min = other.currentData?.minAppVersion;
    try {
      const r = await publish({
        lang,
        ...(Object.keys(set).length && { set }),
        ...(remove.length && { remove }),
        ...(notes.trim() && { notes: notes.trim() }),
        ...(min && { minAppVersion: min }),
      }).unwrap();
      toast(r.unchanged ? "Nothing was different, so no new version was made." : `Published ${langName(lang)} version ${r.version}.`);
      setEdits({});
      setNotes("");
      setDialog(null);
    } catch (e) {
      setError(asApiError(e));
    }
  }

  const failed = english.error ?? other.error;

  return (
    <>
      <PageTitle
        title="Languages"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setDialog("versions")}><History className="size-5" aria-hidden /> Versions</Button>
            <Button onClick={() => setDialog("add")} disabled={!en}><Plus className="size-5" aria-hidden /> Add text</Button>
          </div>
        }
      >
        The words on the app’s buttons and screens. Published changes reach phones without an app update.
      </PageTitle>

      <div role="group" aria-label="Language" className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-4">
        {LANGS.map((l) => {
          const r = report.data?.languages.find((x) => x.lang === l.code);
          const total = r?.total ?? 0;
          const missing = r?.missingKeys.length ?? 0;
          const on = l.code === lang;
          return (
            <button key={l.code} type="button" aria-pressed={on} onClick={() => choose(l.code)} className={clsx("px-4 py-3 text-left focus-visible:-outline-offset-2", on ? "bg-leaf text-white focus-visible:outline-white" : "bg-white hover:bg-leaf-soft")}>
              <span lang={l.code} className="block text-lg font-semibold">{l.native}</span>
              <span className={clsx("block text-sm", on ? "text-white/85" : "text-muted")}>
                {l.code === "en" ? "The base for the others" : !r ? "\u00a0" : missing ? `${missing} of ${total} missing` : "All translated"}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <input type="search" aria-label="Search text" placeholder="Search text or key" className="input max-w-sm" value={search} onChange={(e) => { setSearch(e.target.value); setShown(SHOWN_AT_FIRST); }} />
        {lang !== "en" && <Check label="Only missing" checked={missingOnly} onChange={(e) => { setMissingOnly(e.target.checked); setShown(SHOWN_AT_FIRST); }} />}
      </div>

      {failed && !(en && saved) ? <ErrorNote error={asApiError(failed)} onRetry={() => { english.refetch(); other.refetch(); }} />
        : english.data === null ? <Empty title="No English text on the server yet">Load the backend’s sample data, or add the first text.</Empty>
        : !en || !saved ? <Loading rows={8} />
        : !rows.length ? <Empty title={missingOnly && !q ? "Nothing is missing" : "No text matches"}>{missingOnly && !q ? `Every text has ${langName(lang)}.` : "Try another word."}</Empty>
        : (
          <ul className="divide-y divide-line rounded-lg border border-line bg-white">
            {rows.slice(0, shown).map((key) => {
              const value = edits[key] ?? saved[key] ?? "";
              const problem = key in edits ? problemWith(key, value) : null;
              return (
                <li key={key} className={clsx("grid gap-x-6 gap-y-2 px-4 py-3 md:grid-cols-2", key in edits && "bg-brass-soft")}>
                  <div className="min-w-0">
                    <p className="whitespace-pre-line">{en[key]}</p>
                    <p className="text-sm break-all text-muted">{key}</p>
                  </div>
                  <div>
                    <textarea
                      lang={lang}
                      rows={Math.min(5, Math.max(1, Math.ceil(value.length / 45), value.split("\n").length))}
                      aria-label={`${langName(lang)} for “${en[key]}”`}
                      aria-invalid={!!problem}
                      aria-describedby={problem ? `${key}-problem` : undefined}
                      maxLength={5000}
                      placeholder={lang === "en" ? "" : "Not translated: the app shows English"}
                      className="input"
                      value={value}
                      onChange={(e) => edit(key, e.target.value)}
                    />
                    {problem && <p id={`${key}-problem`} className="mt-1 text-sm text-kumkum">{problem}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      {rows.length > shown && (
        <div className="mt-4 text-center">
          <Button onClick={() => setShown(shown + 100)}>Show more ({rows.length - shown} left)</Button>
        </div>
      )}

      {changed.length > 0 && (
        <div className="sticky bottom-4 z-10 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-leaf-deep px-4 py-3 text-white shadow-lg">
          <p aria-live="polite">
            {changed.length} change{changed.length === 1 ? "" : "s"} to {langName(lang)}
            {problems.length > 0 && `, ${problems.length} to fix first`}
          </p>
          <div className="flex gap-2">
            <Button className="text-ink" onClick={() => { if (window.confirm("Discard these changes?")) setEdits({}); }}>Discard</Button>
            <Button look="primary" className="ring-1 ring-white/50" disabled={problems.length > 0} onClick={() => { setError(null); setDialog("publish"); }}>Publish changes</Button>
          </div>
        </div>
      )}

      {dialog === "publish" && (
        <Confirm title={`Publish ${langName(lang)}?`} action="Publish changes" busy={publishing.isLoading} onConfirm={confirmPublish} onClose={() => setDialog(null)}>
          <p>{changed.length} change{changed.length === 1 ? "" : "s"} will reach phones the next time the app checks. You can take a version back from Versions.</p>
          <Field label="Note" optional hint="What changed, for the list of versions">
            {(a) => <input {...a} className="input" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />}
          </Field>
          {error && <ErrorNote error={error} />}
        </Confirm>
      )}
      {dialog === "versions" && <Versions lang={lang} onClose={() => setDialog(null)} />}
      {dialog === "add" && en && (
        <AddText
          english={en}
          minVersions={{ en: english.data?.minAppVersion, [lang]: other.currentData?.minAppVersion }}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}
