import type { Metadata } from "next";
import { AppVersionsView } from "@/features/app-versions/AppVersionsView";

export const metadata: Metadata = { title: "App versions" };

export default function Page() {
  return <AppVersionsView />;
}
