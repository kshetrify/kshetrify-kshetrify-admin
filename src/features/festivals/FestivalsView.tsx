"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { asApiError, useDeleteFestivalMutation, useFestivalsQuery } from "@/api";
import type { ApiError, Festival } from "@/api/types";
import { useToast } from "@/components/Toast";
import { Button, Confirm, Empty, ErrorNote, IconButton, Loading, PageTitle } from "@/components/ui";
import { longDate, monthName, relativeDay, todayIst, weekdayShort } from "@/lib/dates";
import { FestivalForm } from "./FestivalForm";

export function FestivalsView({ openOn, openId, startYear }: { openOn?: string; openId?: string; startYear?: number }) {
  const today = todayIst();
  const thisYear = Number(today.slice(0, 4));
  // in December, planning is about next year
  const [year, setYear] = useState(startYear ?? (openOn ? Number(openOn.slice(0, 4)) : today.slice(5, 7) === "12" ? thisYear + 1 : thisYear));
  const [search, setSearch] = useState("");
  const [linked, setLinked] = useState(openId);
  const [editing, setEditing] = useState<Festival | "new" | null>(openOn ? "new" : null);
  const [removing, setRemoving] = useState<Festival | null>(null);
  const [removeError, setRemoveError] = useState<ApiError | null>(null);
  const { currentData, error, isFetching, refetch } = useFestivalsQuery({ year });
  const [remove, removal] = useDeleteFestivalMutation();
  const toast = useToast();

  const fromLink = linked ? currentData?.find((f) => f.id === linked) : undefined;
  const open = editing ?? fromLink;
  const closeForm = () => {
    setEditing(null);
    setLinked(undefined);
  };

  const q = search.trim().toLowerCase();
  const list = (currentData ?? []).filter((f) => !q || Object.values(f.name).some((n) => n?.toLowerCase().includes(q)));
  const months = Map.groupBy(list, (f) => f.date.slice(0, 7));

  async function confirmRemove(f: Festival) {
    setRemoveError(null);
    try {
      await remove(f.id).unwrap();
      toast(`Deleted ${f.name.en}.`);
      setRemoving(null);
    } catch (e) {
      setRemoveError(asApiError(e));
    }
  }

  return (
    <>
      <PageTitle title="Festivals" actions={<Button look="primary" onClick={() => setEditing("new")}><Plus className="size-5" aria-hidden /> Add festival</Button>}>
        The app’s festival calendar. Changes show in the app the next time it loads.
      </PageTitle>

      <div className="mb-5 flex flex-wrap gap-3">
        <select aria-label="Year" className="input w-auto" value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {[...new Set([thisYear - 1, thisYear, thisYear + 1, thisYear + 2, year])].sort().map((y) => <option key={y}>{y}</option>)}
        </select>
        <input type="search" aria-label="Search festivals" placeholder="Search by name" className="input max-w-xs" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {error && !currentData ? <ErrorNote error={asApiError(error)} onRetry={refetch} />
        : !currentData ? <Loading />
        : !list.length ? (
          <Empty title={q ? `No festival in ${year} matches “${search.trim()}”` : `No festivals in ${year} yet`}>
            {q ? "Try another spelling or year." : "Add the first one, or choose another year."}
          </Empty>
        ) : (
          <div aria-busy={isFetching} className="space-y-6">
            {[...months].map(([month, items]) => (
              <section key={month} className="grid gap-x-6 gap-y-2 lg:grid-cols-[8rem_minmax(0,1fr)]">
                <h2 className="text-xl font-semibold lg:pt-3">{monthName(`${month}-01`)}</h2>
                <ul className="divide-y divide-line rounded-lg border border-line bg-white">
                  {items.map((f) => (
                    <li key={f.id} className="flex items-center gap-4 px-4 py-2.5">
                      <time dateTime={f.date} title={longDate(f.date)} className="w-10 shrink-0 text-center">
                        <span className={`block text-2xl leading-7 font-semibold tabular-nums ${f.isMajor ? "text-kumkum" : ""}`}>{Number(f.date.slice(8))}</span>
                        <span className="block text-sm text-muted">{weekdayShort(f.date)}</span>
                      </time>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{f.name.en}</p>
                        <p lang="ml" className="text-muted">{f.name.ml}</p>
                      </div>
                      {f.isMajor && <span className="hidden rounded bg-kumkum-soft px-2 py-0.5 text-sm text-kumkum-deep sm:block">Major</span>}
                      {f.date >= today && <span className="hidden w-24 text-right text-sm text-muted md:block">{relativeDay(f.date, today)}</span>}
                      <div className="flex">
                        <IconButton label={`Edit ${f.name.en}`} onClick={() => setEditing(f)}><Pencil aria-hidden /></IconButton>
                        <IconButton label={`Delete ${f.name.en}`} onClick={() => { setRemoveError(null); setRemoving(f); }}><Trash2 aria-hidden /></IconButton>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}

      {open && <FestivalForm festival={open === "new" ? null : open} date={openOn} onClose={closeForm} />}
      {removing && (
        <Confirm title={`Delete ${removing.name.en}?`} action="Delete festival" busy={removal.isLoading} onConfirm={() => confirmRemove(removing)} onClose={() => setRemoving(null)}>
          <p>It leaves the app’s calendar, and anyone who asked to be reminded loses that reminder. This cannot be undone.</p>
          {removeError && <ErrorNote error={removeError} />}
        </Confirm>
      )}
    </>
  );
}
