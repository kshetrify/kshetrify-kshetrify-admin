"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { useDispatch } from "react-redux";
import { asApiError, useDeleteNotificationMutation, useFestivalsQuery, useSendNotificationMutation } from "@/api";
import type { ApiError, Lang, NotificationInput, NotificationKind, SentNotification } from "@/api/types";
import { I18nField } from "@/components/form";
import { Logo } from "@/components/Logo";
import { useToast } from "@/components/Toast";
import { Button, Check, Confirm, Empty, ErrorNote, Field, IconButton, PageTitle, Segments } from "@/components/ui";
import { dateTime, fromInput, isToCome, shortDate } from "@/lib/dates";
import { fromDraft, LANGS, toDraft, type TextDraft } from "@/lib/text";
import { useShelf } from "@/store";
import { notificationGone, notificationSent } from "@/store/shelf";
import { KINDS, SCREENS } from "./kinds";

type Form = { kind: NotificationKind; link: string; title: TextDraft; body: TextDraft; when: "now" | "later"; at: string; push: boolean };
const BLANK: Form = { kind: "festival", link: "/festivals", title: toDraft(), body: toDraft(), when: "now", at: "", push: true };

/** How the alert looks on a phone. The backend falls back to English when a language has no text. */
function Preview({ title, body }: { title: TextDraft; body: TextDraft }) {
  const [lang, setLang] = useState<Lang>("ml");
  return (
    <section aria-label="Preview">
      <Segments label="Preview language" value={lang} onChange={setLang} options={LANGS.map((l) => ({ value: l.code, label: <span lang={l.code}>{l.native}</span> }))} />
      <div className="mt-3 rounded-lg bg-leaf px-4 pt-16 pb-10">
        <div className="flex gap-3 rounded-lg bg-white p-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-leaf"><Logo className="size-7" /></span>
          <div lang={lang} className="min-w-0 break-words">
            <p className="line-clamp-2 font-semibold">{title[lang] || title.en || "Title"}</p>
            <p className="line-clamp-4 whitespace-pre-line text-muted">{body[lang] || body.en || "Message"}</p>
          </div>
        </div>
      </div>
      <p className="mt-2 text-sm text-muted">People get it in the language they chose in the app.</p>
    </section>
  );
}

export function NotificationsView() {
  const form = useForm<Form>({ defaultValues: BLANK });
  const { register, handleSubmit, control, setValue, reset, formState: { errors } } = form;
  const [title, body, when, push] = useWatch({ control, name: ["title", "body", "when", "push"] });
  const festivals = useFestivalsQuery({ upcoming: true });
  const [ready, setReady] = useState<NotificationInput | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [removing, setRemoving] = useState<SentNotification | null>(null);
  const [removeError, setRemoveError] = useState<ApiError | null>(null);
  const [send, sending] = useSendNotificationMutation();
  const [remove, removal] = useDeleteNotificationMutation();
  const { sent } = useShelf();
  const dispatch = useDispatch();
  const toast = useToast();

  const review = handleSubmit((v) => {
    setError(null);
    setReady({
      kind: v.kind, title: fromDraft(v.title)!, body: fromDraft(v.body)!,
      ...(v.link && { link: v.link }),
      // the backend sends phone alerts at once, even for a later time, so a later one goes without
      ...(v.when === "later" ? { sentAt: fromInput(v.at) } : { push: v.push }),
    });
  });

  async function confirmSend(input: NotificationInput) {
    setError(null);
    try {
      const saved = await send(input).unwrap();
      dispatch(notificationSent({ id: saved.id, kind: saved.kind, title: saved.title, body: saved.body, link: saved.link, sentAt: saved.sentAt, pushed: saved.pushed }));
      toast(input.sentAt ? "Scheduled." : input.push ? `Sent. Alerts went to ${saved.pushed.toLocaleString("en-IN")} phone${saved.pushed === 1 ? "" : "s"}.` : "Sent.");
      setReady(null);
      reset(BLANK);
    } catch (e) {
      setError(asApiError(e));
    }
  }

  async function confirmRemove(n: SentNotification) {
    setRemoveError(null);
    try {
      await remove(n.id).unwrap();
    } catch (e) {
      const err = asApiError(e);
      if (err.status !== 404) return setRemoveError(err);
    }
    dispatch(notificationGone(n.id));
    toast("Removed from the app.");
    setRemoving(null);
  }

  return (
    <>
      <PageTitle title="Notifications">Write to everyone who uses the app.</PageTitle>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <FormProvider {...form}>
          <form onSubmit={review} noValidate className="space-y-7 rounded-lg border border-line bg-white p-5">
            <I18nField name="title" label="Title" required max={120} />
            <I18nField name="body" label="Message" required rows={3} max={500} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="About">
                {(a) => (
                  <select {...a} className="input" {...register("kind", { onChange: (e) => setValue("link", KINDS.find((k) => k.id === e.target.value)?.link ?? "") })}>
                    {KINDS.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
                  </select>
                )}
              </Field>
              <Field label="Tapping it opens">
                {(a) => (
                  <select {...a} className="input" {...register("link")}>
                    <optgroup label="Screens">{SCREENS.map((s) => <option key={s.path} value={s.path}>{s.name}</option>)}</optgroup>
                    <optgroup label="Coming festivals">
                      {festivals.data?.filter((f) => f.hasDetails).slice(0, 30).map((f) => <option key={f.id} value={`/festival/${f.id}`}>{f.name.en}, {shortDate(f.date)}</option>)}
                    </optgroup>
                  </select>
                )}
              </Field>
            </div>
            <fieldset>
              <legend className="text-lg font-semibold">When</legend>
              <div className="mt-2 flex flex-wrap gap-x-8 gap-y-2">
                <label className="flex items-center gap-3"><input type="radio" value="now" {...register("when")} className="size-5 accent-kumkum" /> Now</label>
                <label className="flex items-center gap-3"><input type="radio" value="later" {...register("when")} className="size-5 accent-kumkum" /> Later</label>
              </div>
              <div className="mt-4">
                {when === "later" ? (
                  <div className="max-w-sm">
                    <Field label="Date and time" error={errors.at?.message} hint="Indian time. It appears in the app’s notification list then, without a phone alert: the server can only send alerts straight away.">
                      {(a) => (
                        <input {...a} type="datetime-local" className="input" {...register("at", {
                          validate: (v, all) => all.when !== "later" || (!!v && Date.parse(fromInput(v)) > Date.now()) || "Choose a time that is still to come.",
                        })} />
                      )}
                    </Field>
                  </div>
                ) : (
                  <Check label="Also alert phones" hint="Shows on the lock screen. Without this, it only appears in the app’s notification list." {...register("push")} />
                )}
              </div>
            </fieldset>
            <Button type="submit" look="primary">{when === "later" ? "Review and schedule" : "Review and send"}</Button>
          </form>
        </FormProvider>
        <Preview title={title} body={body} />
      </div>

      <section className="mt-10">
        <h2 className="text-xl font-semibold">Sent from this browser</h2>
        <p className="mb-4 max-w-[75ch] text-muted">The server cannot list sent notifications yet, so ones sent from another computer are not here.</p>
        {!sent.length ? <Empty title="Nothing sent yet" /> : (
          <ul className="divide-y divide-line rounded-lg border border-line bg-white">
            {sent.map((n) => (
              <li key={n.id} className="flex items-start gap-4 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{n.title.en}</p>
                  <p className="line-clamp-2 text-muted">{n.body.en}</p>
                  <p className="mt-1 text-sm">
                    {isToCome(n.sentAt) ? "Scheduled for " : ""}{dateTime(n.sentAt)}
                    {n.pushed > 0 && `, alerts to ${n.pushed.toLocaleString("en-IN")} phones`}
                  </p>
                </div>
                <IconButton label={`Remove ${n.title.en}`} onClick={() => { setRemoveError(null); setRemoving(n); }}><Trash2 aria-hidden /></IconButton>
              </li>
            ))}
          </ul>
        )}
      </section>

      {ready && (
        <Confirm
          title={ready.sentAt ? "Schedule for everyone?" : "Send to everyone?"}
          action={ready.sentAt ? "Schedule notification" : "Send notification"}
          busy={sending.isLoading}
          onConfirm={() => confirmSend(ready)}
          onClose={() => { if (!sending.isLoading) setReady(null); }}
        >
          <p className="font-semibold">{ready.title.en}</p>
          <p className="whitespace-pre-line">{ready.body.en}</p>
          <p className="text-muted">
            {ready.sentAt ? `It appears in the app on ${dateTime(ready.sentAt)}.`
              : push ? "Every signed-in phone gets an alert straight away. An alert cannot be taken back."
              : "It appears in the app’s notification list straight away, without a phone alert."}
          </p>
          {error && <ErrorNote error={error} />}
        </Confirm>
      )}
      {removing && (
        <Confirm title={`Remove ${removing.title.en}?`} action="Remove notification" busy={removal.isLoading} onConfirm={() => confirmRemove(removing)} onClose={() => setRemoving(null)}>
          <p>It leaves the notification list in the app. Alerts already shown on phones stay there.</p>
          {removeError && <ErrorNote error={removeError} />}
        </Confirm>
      )}
    </>
  );
}
