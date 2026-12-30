"use client";

import clsx from "clsx";
import { ChevronRight, Heart, Share2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { asApiError, useFestivalsQuery, usePostsQuery, useTextReportQuery, useVersionSettingsQuery } from "@/api";
import type { Festival, SentNotification, StatusPost } from "@/api/types";
import { buttonClass, ErrorNote, Loading } from "@/components/ui";
import { addDays, dateTime, dayOf, daysBetween, longDate, monthYear, relativeDay, shortDate, todayIst, weekdayShort } from "@/lib/dates";
import { langName } from "@/lib/text";
import { useShelf } from "@/store";
import { PostImage } from "../status/PostImage";
import { waiting } from "../status/waiting";

const DAYS = 28;

type DayPlan = { festivals: Festival[]; posts: StatusPost[]; notifications: SentNotification[] };

/** The next four weeks, like a page of a wall calendar. Choosing a day shows what is planned for it. */
function Calendar({ today, festivals, posts, sent }: { today: string; festivals: Festival[]; posts: StatusPost[]; sent: SentNotification[] }) {
  const [chosen, setChosen] = useState(today);
  const days = Array.from({ length: DAYS }, (_, i) => addDays(today, i));
  const planFor = (d: string): DayPlan => ({
    festivals: festivals.filter((f) => f.date === d),
    posts: posts.filter((p) => p.isPublished && dayOf(p.publishedAt) === d),
    notifications: sent.filter((n) => dayOf(n.sentAt) === d),
  });
  const plan = planFor(chosen);
  const nothing = !plan.festivals.length && !plan.posts.length && !plan.notifications.length;
  const last = days[DAYS - 1];
  const range = monthYear(today) === monthYear(last) ? monthYear(today) : `${monthYear(today)} to ${monthYear(last)}`;

  return (
    <section aria-label="Next four weeks" className="overflow-hidden rounded-lg border border-line bg-white">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 px-5 pt-4 pb-3">
        <h2 className="text-xl font-semibold">{range}</h2>
        <ul className="flex flex-wrap gap-x-4 text-sm text-muted">
          <li className="flex items-center gap-1.5"><span aria-hidden className="size-2.5 rounded-full bg-leaf" /> Scheduled post</li>
          <li className="flex items-center gap-1.5"><span aria-hidden className="size-2.5 rounded-full bg-brass" /> Notification</li>
        </ul>
      </div>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="grid grid-cols-7 gap-px border-y border-line bg-line lg:border-b-0">
          {days.map((d) => {
            const p = planFor(d);
            const major = p.festivals.find((f) => f.isMajor);
            const named = major ?? p.festivals[0];
            const summary = [
              ...p.festivals.map((f) => f.name.en),
              ...(p.posts.length ? [`${p.posts.length} scheduled post${p.posts.length === 1 ? "" : "s"}`] : []),
              ...(p.notifications.length ? [`${p.notifications.length} notification${p.notifications.length === 1 ? "" : "s"}`] : []),
            ];
            return (
              <button
                key={d}
                type="button"
                aria-pressed={d === chosen}
                aria-label={`${longDate(d)}${d === today ? ", today" : ""}${summary.length ? `: ${summary.join(", ")}` : ""}`}
                onClick={() => setChosen(d)}
                className={clsx(
                  "relative flex min-h-16 flex-col p-1.5 text-left focus-visible:z-10 focus-visible:-outline-offset-2 sm:min-h-24 sm:p-2",
                  major ? "bg-kumkum text-white" : "bg-white hover:bg-leaf-soft",
                  d === chosen && (major ? "ring-3 ring-brass ring-inset" : "ring-3 ring-leaf ring-inset"),
                )}
              >
                <span className={clsx("text-xs", major ? "text-white/85" : "text-muted")}>{d === today ? "Today" : weekdayShort(d)}</span>
                <span className="text-xl leading-6 font-semibold tabular-nums">{Number(d.slice(8))}</span>
                {named && <span lang="ml" className={clsx("mt-0.5 hidden text-sm leading-tight sm:line-clamp-2", !major && "text-kumkum")}>{named.name.ml}</span>}
                {named && !major && <span aria-hidden className="mt-1 h-1 w-4 rounded-full bg-kumkum sm:hidden" />}
                <span aria-hidden className="mt-auto flex gap-1 pt-1">
                  {p.posts.length > 0 && <span className={clsx("size-2.5 rounded-full", major ? "bg-white" : "bg-leaf")} />}
                  {p.notifications.length > 0 && <span className="size-2.5 rounded-full bg-brass" />}
                </span>
              </button>
            );
          })}
        </div>
        <div aria-live="polite" className="flex flex-col p-5 lg:border-t lg:border-l lg:border-line">
          <h3 className="text-lg font-semibold">{longDate(chosen)}</h3>
          <div className="mt-2 mb-5 space-y-3">
            {nothing && <p className="text-muted">Nothing planned.</p>}
            {plan.festivals.map((f) => (
              <p key={f.id}><span className="font-medium">{f.name.en}</span><br /><span lang="ml" className="text-muted">{f.name.ml}</span></p>
            ))}
            {plan.posts.map((p) => <p key={p.id}>Status post “{p.tag.en}”<br /><span className="text-sm text-muted">{dateTime(p.publishedAt)}</span></p>)}
            {plan.notifications.map((n) => <p key={n.id}>Notification “{n.title.en}”<br /><span className="text-sm text-muted">{dateTime(n.sentAt)}</span></p>)}
          </div>
          <div className="mt-auto flex flex-wrap gap-2">
            <Link href={chosen === today ? "/status" : `/status?add=${chosen}`} className={buttonClass("primary")}>{chosen === today ? "Go to status posts" : "Schedule a post"}</Link>
            <Link href={`/festivals?add=${chosen}`} className={buttonClass()}>Add festival</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

type Task = { text: string; detail: string; href: string };

export function DashboardView() {
  const today = todayIst();
  const festivals = useFestivalsQuery({ upcoming: true });
  const latest = usePostsQuery({ sort: "latest", page: 1 });
  const popular = usePostsQuery({ sort: "trending", page: 1 });
  const texts = useTextReportQuery();
  const version = useVersionSettingsQuery();
  const shelf = useShelf();
  const scheduled = waiting(shelf.posts);

  const tasks = useMemo<Task[]>(() => {
    const out: Task[] = [];
    const newest = latest.data?.items[0];
    if (latest.data) {
      const gap = newest ? daysBetween(dayOf(newest.publishedAt), today) : null;
      if (gap === null) out.push({ text: "Add the first status post", detail: "The Status screen in the app is empty", href: "/status" });
      else if (gap >= 2) out.push({ text: "Add a new status post", detail: `The last one was ${gap} days ago`, href: "/status" });
    }
    for (const f of festivals.data ?? []) {
      if (!f.isMajor || daysBetween(today, f.date) > 60) continue;
      const lacks = [!f.imageKey && "an image", !f.hasDetails && "a details page"].filter(Boolean).join(" and ");
      if (lacks) out.push({ text: `Finish ${f.name.en}`, detail: `${shortDate(f.date)}, ${relativeDay(f.date, today)}. Needs ${lacks}`, href: `/festivals?edit=${f.id}&year=${f.date.slice(0, 4)}` });
    }
    for (const l of texts.data?.languages ?? []) {
      if (l.missingKeys.length) out.push({ text: `Translate ${l.missingKeys.length} texts into ${langName(l.lang)}`, detail: `${l.translated} of ${l.total} done. The app shows English for the rest`, href: `/languages?lang=${l.lang}` });
    }
    return out;
  }, [festivals.data, latest.data, texts.data, today]);

  const failed = [festivals, latest, popular, texts].find((r) => r.error && !r.data);
  const loadingTasks = !festivals.data || !latest.data || !texts.data;

  return (
    <div className="space-y-8">
      <h1 className="sr-only">Dashboard</h1>
      {failed && <ErrorNote error={asApiError(failed.error)} onRetry={() => { festivals.refetch(); latest.refetch(); popular.refetch(); texts.refetch(); }} />}
      {version.data?.maintenance && (
        <Link href="/app-versions" className="block rounded-lg bg-kumkum px-5 py-4 font-medium text-white hover:bg-kumkum-deep">
          Maintenance is on: nobody can use the app. Open App versions to turn it off.
        </Link>
      )}
      {festivals.data ? <Calendar today={today} festivals={festivals.data} posts={scheduled} sent={shelf.sent} /> : !festivals.error && <Loading rows={6} />}

      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-xl font-semibold">To do</h2>
          {loadingTasks && !tasks.length ? !failed && <Loading rows={3} /> : !tasks.length ? <p className="text-muted">Everything is up to date.</p> : (
            <ul className="divide-y divide-line rounded-lg border border-line bg-white">
              {tasks.map((t) => (
                <li key={t.text}>
                  <Link href={t.href} className="flex items-center gap-3 px-4 py-3 hover:bg-leaf-soft focus-visible:-outline-offset-2">
                    <span className="min-w-0 flex-1"><span className="block font-medium">{t.text}</span><span className="block text-sm text-muted">{t.detail}</span></span>
                    <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold">Most shared in the last 30 days</h2>
          {!popular.data ? !popular.error && <Loading rows={3} /> : !popular.data.items.length ? <p className="text-muted">No posts in the last 30 days.</p> : (
            <ul className="divide-y divide-line rounded-lg border border-line bg-white">
              {popular.data.items.slice(0, 5).map((p) => (
                <li key={p.id} className="flex items-center gap-4 px-4 py-2.5">
                  <div className="size-12 shrink-0 overflow-hidden rounded-md"><PostImage small post={p} className="size-12" /></div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{p.tag.en}</p>
                    <p className="text-sm text-muted">{shortDate(dayOf(p.publishedAt))}</p>
                  </div>
                  <span className="flex items-center gap-1.5 tabular-nums"><Heart className="size-4 text-muted" aria-hidden /><span className="sr-only">Likes:</span>{p.likesCount.toLocaleString("en-IN")}</span>
                  <span className="flex items-center gap-1.5 tabular-nums"><Share2 className="size-4 text-muted" aria-hidden /><span className="sr-only">Shares:</span>{p.sharesCount.toLocaleString("en-IN")}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
