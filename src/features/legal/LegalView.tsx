"use client";

import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { asApiError, useLegalListQuery } from "@/api";
import { Button, Empty, ErrorNote, Loading, PageTitle, Segments } from "@/components/ui";
import { longDate } from "@/lib/dates";
import { HelpEditor } from "./HelpEditor";
import { LegalForm } from "./LegalForm";

export function LegalView() {
  const [tab, setTab] = useState<"legal" | "help">("legal");
  const [helpDirty, setHelpDirty] = useState(false);
  /** A document's slug, or "" for a new one */
  const [editing, setEditing] = useState<string | null>(null);
  const { data, error, refetch } = useLegalListQuery();

  useEffect(() => {
    if (!helpDirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [helpDirty]);

  function choose(next: "legal" | "help") {
    if (next === tab || (helpDirty && !window.confirm("Leave without saving? Your changes will be lost."))) return;
    setHelpDirty(false);
    setTab(next);
  }

  return (
    <>
      <PageTitle title="Legal and help" actions={tab === "legal" && <Button look="primary" onClick={() => setEditing("")}><Plus className="size-5" aria-hidden /> Add document</Button>}>
        Policies and the help page, in Malayalam and English.
      </PageTitle>
      <div className="mb-6"><Segments label="Show" value={tab} onChange={choose} options={[{ value: "legal", label: "Legal documents" }, { value: "help", label: "Help page" }]} /></div>
      {tab === "help" ? <HelpEditor dirty={helpDirty} onDirty={setHelpDirty} />
        : error && !data ? <ErrorNote error={asApiError(error)} onRetry={refetch} />
        : !data ? <Loading rows={3} />
        : !data.length ? <Empty title="No legal documents yet">Add your privacy policy and terms of use before you release the app.</Empty>
        : (
          <ul className="divide-y divide-line rounded-lg border border-line bg-white">
            {data.map((d) => (
              <li key={d.slug} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="font-semibold">{d.title}</p>
                  <p className="text-sm text-muted">Version {d.version}, effective {longDate(d.effectiveDate)}</p>
                </div>
                <Button aria-label={`Write a new version of ${d.title}`} onClick={() => setEditing(d.slug)}>Write new version</Button>
              </li>
            ))}
          </ul>
        )}
      {editing !== null && <LegalForm slug={editing || null} onClose={() => setEditing(null)} />}
    </>
  );
}
