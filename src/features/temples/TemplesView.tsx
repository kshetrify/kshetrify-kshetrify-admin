"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { asApiError, useDeitiesQuery, useDeleteTempleMutation, useTemplesQuery } from "@/api";
import type { ApiError, Temple } from "@/api/types";
import { useToast } from "@/components/Toast";
import { Button, Confirm, Empty, ErrorNote, IconButton, Loading, PageTitle, Segments } from "@/components/ui";
import { useShelf } from "@/store";
import { templeGone } from "@/store/shelf";
import { TempleForm } from "./TempleForm";

/** The backend's Home sends this many featured temples. */
const ON_HOME = 6;

export function TemplesView() {
  const [view, setView] = useState<"shown" | "hidden">("shown");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Temple | "new" | null>(null);
  const [removing, setRemoving] = useState<Temple | null>(null);
  const [removeError, setRemoveError] = useState<ApiError | null>(null);
  const { data, error, refetch } = useTemplesQuery();
  const deities = useDeitiesQuery();
  const shown = new Set(data?.map((t) => t.id));
  const hidden = useShelf().temples.filter((t) => !shown.has(t.id)); // shown again from another computer
  const [remove, removal] = useDeleteTempleMutation();
  const dispatch = useDispatch();
  const toast = useToast();

  const q = search.trim().toLowerCase();
  const all = view === "hidden" ? hidden : data;
  const list = all?.filter((t) => !q || [t.name.en, t.name.ml, t.location.en, t.location.ml].some((s) => s.toLowerCase().includes(q)));
  const onHome = new Set(data?.filter((t) => t.isFeatured).slice(0, ON_HOME).map((t) => t.id));
  const nextOrder = Math.max(-1, ...(data ?? []).map((t) => t.sortOrder)) + 1;

  async function confirmRemove(t: Temple) {
    setRemoveError(null);
    try {
      await remove(t.id).unwrap();
    } catch (e) {
      const err = asApiError(e);
      if (err.status !== 404) return setRemoveError(err);
    }
    dispatch(templeGone(t.id));
    toast(`Deleted ${t.name.en}.`);
    setRemoving(null);
  }

  return (
    <>
      <PageTitle title="Temples" actions={<Button look="primary" disabled={!data} onClick={() => setEditing("new")}><Plus className="size-5" aria-hidden /> Add temple</Button>}>
        Temple pages in the app, in the order people see them.
      </PageTitle>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Segments label="Show" value={view} onChange={setView} options={[{ value: "shown", label: "In the app" }, { value: "hidden", label: `Hidden (${hidden.length})` }]} />
        <input type="search" aria-label="Search temples" placeholder="Search by name or place" className="input max-w-xs" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {view === "hidden" && (
        <p className="mb-5 max-w-[75ch] text-muted">These were hidden from this browser. Temples hidden on another computer are not listed, because the server cannot list them yet.</p>
      )}

      {error && !data ? <ErrorNote error={asApiError(error)} onRetry={refetch} />
        : !list ? <Loading />
        : !list.length ? <Empty title={q ? `No temple matches “${search.trim()}”` : view === "hidden" ? "Nothing hidden" : "No temples yet"}>{q ? "Try another spelling." : view === "hidden" ? "Switch off “Show in the app” on a temple to hide it." : "Add the first one."}</Empty>
        : (
          <ul className="divide-y divide-line rounded-lg border border-line bg-white">
            {list.map((t) => (
              <li key={t.id} className="flex items-center gap-4 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{t.name.en}</p>
                  <p lang="ml" className="text-muted">{t.name.ml}</p>
                  <p className="text-sm text-muted">{t.location.en}</p>
                </div>
                <span className="hidden w-40 text-sm text-muted lg:block">{deities.data?.find((d) => d.id === t.deityId)?.name.en}</span>
                <span className="hidden w-28 sm:block">
                  {onHome.has(t.id) ? <span className="rounded bg-leaf-soft px-2 py-0.5 text-sm">On Home</span>
                    : t.isFeatured && view === "shown" ? <span className="text-sm text-muted">Featured, but not in the first {ON_HOME}</span> : null}
                </span>
                <span className="flex">
                  <IconButton label={`Edit ${t.name.en}`} onClick={() => setEditing(t)}><Pencil aria-hidden /></IconButton>
                  <IconButton label={`Delete ${t.name.en}`} onClick={() => { setRemoveError(null); setRemoving(t); }}><Trash2 aria-hidden /></IconButton>
                </span>
              </li>
            ))}
          </ul>
        )}

      {editing && <TempleForm temple={editing === "new" ? null : editing} nextOrder={nextOrder} onClose={() => setEditing(null)} />}
      {removing && (
        <Confirm title={`Delete ${removing.name.en}?`} action="Delete temple" busy={removal.isLoading} onConfirm={() => confirmRemove(removing)} onClose={() => setRemoving(null)}>
          <p>Its page leaves the app, and festivals linked to it lose the link. This cannot be undone. To take it down for now, edit it and switch off “Show in the app”.</p>
          {removeError && <ErrorNote error={removeError} />}
        </Confirm>
      )}
    </>
  );
}
