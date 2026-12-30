import type { Metadata } from "next";
import { AccountView } from "@/features/account/AccountView";
import { mode } from "@/lib/server/config";

export const metadata: Metadata = { title: "Account" };

export default function Page() {
  return <AccountView mode={mode()} />;
}
