import type { Metadata } from "next";
import { LegalView } from "@/features/legal/LegalView";

export const metadata: Metadata = { title: "Legal and help" };

export default function Page() {
  return <LegalView />;
}
