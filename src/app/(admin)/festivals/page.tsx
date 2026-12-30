import type { Metadata } from "next";
import { FestivalsView } from "@/features/festivals/FestivalsView";

export const metadata: Metadata = { title: "Festivals" };

/** ?add=2027-01-15 opens the form for that day; ?edit=vishu-2027&year=2027 opens that festival. */
export default async function Page({ searchParams }: PageProps<"/festivals">) {
  const { add, edit, year } = await searchParams;
  return (
    <FestivalsView
      openOn={typeof add === "string" && /^\d{4}-\d{2}-\d{2}$/.test(add) ? add : undefined}
      openId={typeof edit === "string" ? edit : undefined}
      startYear={typeof year === "string" && /^20\d{2}$/.test(year) ? Number(year) : undefined}
    />
  );
}
