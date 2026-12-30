import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { DEMO_CREDENTIALS } from "@/lib/demo/credentials";
import { mode } from "@/lib/server/config";
import { hasSession } from "@/lib/server/session";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { ended } = await searchParams;
  if (!ended && (await hasSession())) redirect("/");
  return (
    <main className="grid min-h-dvh bg-white md:grid-cols-2">
      <div className="flex flex-col justify-between gap-8 bg-leaf p-6 text-white md:p-12">
        <p className="flex items-center gap-3 text-2xl font-semibold"><Logo className="size-10" /> Kshetrify</p>
        <p lang="ml" className="text-[clamp(2rem,4.2vw,3.75rem)] leading-tight font-semibold text-balance">
          ക്ഷേത്രവിശേഷങ്ങൾ ഓരോ ദിവസവും
        </p>
        <p className="max-w-[40ch] text-white/85">Festivals, status posts, notifications and app text, kept up to date in one place.</p>
      </div>
      <div className="grid place-items-center p-6 md:p-12">
        <LoginForm ended={!!ended} sample={mode() === "demo" ? DEMO_CREDENTIALS : null} />
      </div>
    </main>
  );
}
