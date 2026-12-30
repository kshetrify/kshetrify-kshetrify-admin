import type { Metadata } from "next";
import type { Lang } from "@/api/types";
import { LanguagesView } from "@/features/languages/LanguagesView";

export const metadata: Metadata = { title: "Languages" };

/** /languages?lang=ta opens that language. */
export default async function Page({ searchParams }: PageProps<"/languages">) {
  const { lang } = await searchParams;
  return <LanguagesView start={(["ml", "en", "hi", "ta"] as Lang[]).find((l) => l === lang) ?? "ml"} />;
}
