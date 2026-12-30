"use client";

import { useState } from "react";
import { asApiError, useShowVersionMutation, useTextVersionsQuery } from "@/api";
import type { ApiError, BundleVersion, Lang } from "@/api/types";
import { useToast } from "@/components/Toast";
import { Button, Confirm, Dialog, ErrorNote, Loading } from "@/components/ui";
import { dateTime } from "@/lib/dates";
import { langName } from "@/lib/text";

export function Versions({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const { data, error, refetch } = useTextVersionsQuery(lang);
  const [change, changing] = useShowVersionMutation();
  const [asking, setAsking] = useState<BundleVersion | null>(null);
  const [failed, setFailed] = useState<ApiError | null>(null);
  const toast = useToast();
  const visible = data?.filter((v) => v.isPublished) ?? [];
  const current = visible[0]?.version;

  async function apply(v: BundleVersion) {
    setFailed(null);
    try {
      await change({ lang, version: v.version, show: !v.isPublished }).unwrap();
      toast(v.isPublished ? `Took back version ${v.version}.` : `Version ${v.version} is available again.`);
      setAsking(null);
    } catch (e) {
      setFailed(asApiError(e));
    }
  }

  return (
    <Dialog title={`${langName(lang)} versions`} onClose={onClose}>
      <div className="flex-1 overflow-y-auto px-5 py-5">
        {error && !data ? <ErrorNote error={asApiError(error)} onRetry={refetch} /> : !data ? <Loading /> : (
          <ul className="divide-y divide-line">
            {data.map((v) => (
              <li key={v.version} className="flex items-start justify-between gap-4 py-3">
                <div>
                  <p className="font-semibold">
                    Version {v.version}
                    {v.version === current && <span className="ml-2 rounded bg-leaf-soft px-2 py-0.5 text-sm font-normal">In the app</span>}
                    {!v.isPublished && <span className="ml-2 text-sm font-normal text-muted">Taken back</span>}
                  </p>
                  <p className="text-sm text-muted">
                    {dateTime(v.publishedAt)}, {v.keyCount} texts{v.minAppVersion && `, app ${v.minAppVersion} and newer`}
                  </p>
                  {v.notes && <p className="mt-1">{v.notes}</p>}
                </div>
                {/* taking back the only visible version would leave the language with no text on the server */}
                {(!v.isPublished || (v.version === current && visible.length > 1)) && (
                  <Button onClick={() => { setFailed(null); setAsking(v); }}>{v.isPublished ? "Take back" : "Use again"}</Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      {asking && (
        <Confirm
          title={asking.isPublished ? `Take back version ${asking.version}?` : `Use version ${asking.version} again?`}
          action={asking.isPublished ? "Take back" : "Use again"}
          busy={changing.isLoading}
          onConfirm={() => apply(asking)}
          onClose={() => setAsking(null)}
        >
          <p>
            {asking.isPublished
              ? `The server goes back to version ${visible[1]?.version}. You can bring this one back later.`
              : asking.version > (current ?? 0)
                ? "It becomes the newest version, so apps will download it."
                : `Version ${current} is newer, so apps keep using that one.`}
          </p>
          {failed && <ErrorNote error={failed} />}
        </Confirm>
      )}
    </Dialog>
  );
}
