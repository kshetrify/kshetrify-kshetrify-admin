import type { Metadata } from "next";
import { TemplesView } from "@/features/temples/TemplesView";

export const metadata: Metadata = { title: "Temples" };

export default function Page() {
  return <TemplesView />;
}
