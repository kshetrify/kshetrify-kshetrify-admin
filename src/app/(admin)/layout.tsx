import { redirect } from "next/navigation";
import { Providers } from "@/components/Providers";
import { Shell } from "@/components/Shell";
import { mode } from "@/lib/server/config";
import { hasSession } from "@/lib/server/session";

export default async function AdminLayout({ children }: LayoutProps<"/">) {
  if (!(await hasSession())) redirect("/login");
  return (
    <Providers mode={mode()}>
      <Shell mode={mode()}>{children}</Shell>
    </Providers>
  );
}
