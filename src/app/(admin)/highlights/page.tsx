import type { Metadata } from "next";
import { HighlightsView } from "@/features/highlights/HighlightsView";

export const metadata: Metadata = { title: "Daily highlights" };

export default function Page() {
  return <HighlightsView />;
}
