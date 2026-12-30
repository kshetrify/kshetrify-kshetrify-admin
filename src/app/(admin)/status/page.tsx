import type { Metadata } from "next";
import { StatusView } from "@/features/status/StatusView";

export const metadata: Metadata = { title: "Status posts" };

/** /status?add=2027-01-15 opens the form, scheduled for that day. */
export default async function Page({ searchParams }: PageProps<"/status">) {
  const { add } = await searchParams;
  return <StatusView openOn={typeof add === "string" && /^\d{4}-\d{2}-\d{2}$/.test(add) ? add : undefined} />;
}
