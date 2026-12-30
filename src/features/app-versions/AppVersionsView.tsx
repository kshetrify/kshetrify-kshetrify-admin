"use client";

import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { asApiError, useSaveVersionSettingsMutation, useVersionHistoryQuery, useVersionSettingsQuery } from "@/api";
import type { ApiError, VersionInput, VersionSettings } from "@/api/types";
import { changedFields, TextField } from "@/components/form";
import { useToast } from "@/components/Toast";
import { Button, Check, Confirm, ErrorNote, Loading, PageTitle } from "@/components/ui";
import { dateTime } from "@/lib/dates";
import { compareVersions, describeChange, MESSAGES, VERSION } from "./rules";

type Form = Required<Omit<VersionInput, "maintenance">>;

const toForm = (s: VersionSettings): Form => ({
  latestVersion: s.latestVersion, minimumVersion: s.minimumVersion, storeUrl: s.storeUrl, blockBelowMinimum: s.blockBelowMinimum,
  optionalEn: s.messages.optional.en, optionalMl: s.messages.optional.ml,
  requiredEn: s.messages.required.en, requiredMl: s.messages.required.ml,
  maintenanceEn: s.messages.maintenance.en, maintenanceMl: s.messages.maintenance.ml,
});
const tidy = (v: Form): Form =>
  Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typeof x === "string" ? x.trim() : x])) as Form;
const versionRule = (v: string) => !v.trim() || VERSION.test(v.trim()) || "Use numbers and dots, like 1.4.0.";

function Maintenance({ on }: { on: boolean }) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [save, { isLoading }] = useSaveVersionSettingsMutation();
  const toast = useToast();

  async function apply() {
    setError(null);
    try {
      await save({ maintenance: !on }).unwrap();
      toast(on ? "Maintenance is off. The app works again." : "Maintenance is on.");
      setAsking(false);
    } catch (e) {
      setError(asApiError(e));
    }
  }

  return (
    <section className={`flex flex-wrap items-center justify-between gap-4 rounded-lg border p-5 ${on ? "border-kumkum bg-kumkum text-white" : "border-line bg-white"}`}>
      <div>
        <h2 className="text-xl font-semibold">{on ? "Maintenance is on" : "The app is open"}</h2>
        <p className={on ? "text-white/90" : "text-muted"}>{on ? "Everyone sees the maintenance screen instead of the app." : "Turn on maintenance to close the app to everyone for a while."}</p>
      </div>
      <Button look={on ? "plain" : "danger"} className={on ? "text-ink" : undefined} onClick={() => { setError(null); setAsking(true); }}>{on ? "Turn off maintenance" : "Turn on maintenance"}</Button>
      {asking && (
        <div className="text-ink">
          <Confirm title={on ? "Open the app again?" : "Close the app to everyone?"} action={on ? "Turn off maintenance" : "Turn on maintenance"} busy={isLoading} onConfirm={apply} onClose={() => setAsking(false)}>
            <p>{on ? "The app opens again on each phone the next time it checks with the server." : "Everyone who opens the app sees only the maintenance screen until you turn this off again."}</p>
            {error && <ErrorNote error={error} />}
          </Confirm>
        </div>
      )}
    </section>
  );
}

function RulesForm({ settings }: { settings: VersionSettings }) {
  const [start] = useState(() => toForm(settings));
  const form = useForm<Form>({ defaultValues: start });
  const [save, { isLoading }] = useSaveVersionSettingsMutation();
  const [asking, setAsking] = useState<Partial<Form> | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const toast = useToast();

  async function apply(changes: Partial<Form>) {
    setError(null);
    try {
      await save(changes).unwrap(); // the form starts afresh from the saved settings
      toast("Saved the version rules.");
    } catch (e) {
      setError(asApiError(e));
      throw e;
    }
  }

  const submit = form.handleSubmit((v) => {
    setError(null);
    const now = tidy(v);
    const changes = changedFields(start, now);
    if (!Object.keys(changes).length) return toast("Nothing was changed.");
    const stricter = now.blockBelowMinimum && now.minimumVersion && ("minimumVersion" in changes || "blockBelowMinimum" in changes);
    if (stricter) setAsking(changes);
    else return apply(changes).catch(() => undefined);
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="space-y-8 rounded-lg border border-line bg-white p-5">
        <div>
          <h2 className="mb-3 text-xl font-semibold">Version rules</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <TextField name="latestVersion" label="Newest version" optional placeholder="1.4.0" hint="Older versions are offered an update" rules={{
              validate: (v: string, all) => {
                const ok = versionRule(v);
                if (ok !== true || !v.trim() || !VERSION.test(all.minimumVersion.trim())) return ok;
                return compareVersions(v.trim(), all.minimumVersion.trim()) >= 0 || "This is older than the oldest allowed version.";
              },
            }} />
            <TextField name="minimumVersion" label="Oldest allowed version" optional placeholder="1.2.0" hint="Leave empty to allow every version" rules={{ validate: versionRule, deps: ["latestVersion"] }} />
            <TextField name="storeUrl" label="Store link" optional hint="Opened by the update button" max={500} rules={{ validate: (v: string) => !v.trim() || /^https:\/\/\S+$/.test(v.trim()) || "Use a full https:// address." }} />
            <div className="self-center">
              <Check label="Block versions that are too old" hint="Off: they get a message they can close" {...form.register("blockBelowMinimum")} />
            </div>
          </div>
        </div>
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold">Messages</h2>
            <p className="text-muted">Leave one empty to use the app’s own wording. These are in Malayalam and English only.</p>
          </div>
          {MESSAGES.map((m) => (
            <fieldset key={m.kind}>
              <legend className="font-semibold">{m.label}</legend>
              <p className="text-sm text-muted">{m.hint}</p>
              <div className="mt-2 grid gap-4 md:grid-cols-2">
                <TextField name={`${m.kind}Ml`} label="Malayalam" lang="ml" rows={2} max={500} optional />
                <TextField name={`${m.kind}En`} label="English" lang="en" rows={2} max={500} optional />
              </div>
            </fieldset>
          ))}
        </div>
        {error && !asking && <ErrorNote error={error} />}
        <Button type="submit" look="primary" busy={isLoading}>Save rules</Button>
      </form>
      {asking && (
        <Confirm title={`Block versions older than ${form.getValues("minimumVersion").trim()}?`} action="Save and block" busy={isLoading} onConfirm={() => apply(asking).then(() => setAsking(null), () => undefined)} onClose={() => setAsking(null)}>
          <p>People on an older version cannot use the app until they update. Check first that the newer version is live in the store.</p>
          {error && <ErrorNote error={error} />}
        </Confirm>
      )}
    </FormProvider>
  );
}

function History() {
  const { data, error, refetch } = useVersionHistoryQuery();
  return (
    <section>
      <h2 className="mb-3 text-xl font-semibold">History</h2>
      {error && !data ? <ErrorNote error={asApiError(error)} onRetry={refetch} /> : !data ? <Loading rows={2} /> : !data.length ? <p className="text-muted">Nothing saved from here yet.</p> : (
        <ul className="divide-y divide-line rounded-lg border border-line bg-white">
          {data.map((h, i) => (
            <li key={h.id} className="px-4 py-3">
              {/* the list stops at 30, so the last of a full list has an earlier one that is not here */}
              <p className="font-medium">{i === 29 ? "Earlier settings" : describeChange(h.settings, data[i + 1]?.settings)}</p>
              <p className="text-sm break-words text-muted">{dateTime(h.createdAt)}, {h.changedBy}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function AppVersionsView() {
  const { data, error, refetch } = useVersionSettingsQuery();
  return (
    <>
      <PageTitle title="App versions">Which versions of the Android app may run, and what people are told. Phones pick up changes the next time the app checks with the server.</PageTitle>
      {error && !data ? <ErrorNote error={asApiError(error)} onRetry={refetch} /> : !data ? <Loading /> : (
        <div className="space-y-8">
          <Maintenance on={data.maintenance} />
          {/* keyed on the rules alone, so switching maintenance does not wipe what is being typed */}
          <RulesForm key={JSON.stringify(toForm(data))} settings={data} />
          <History />
        </div>
      )}
    </>
  );
}
