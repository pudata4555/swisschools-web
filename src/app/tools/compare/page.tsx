import type { Metadata } from "next";
import ToolPage from "@/components/tools/ToolPage";
import CompareTool from "@/components/tools/CompareTool";
import { getToolData } from "@/lib/api";

export const metadata: Metadata = {
  title: "Compare Swiss Universities",
  description: "Compare up to three Swiss universities side by side: type, location, programmes by level, English-taught programmes and listed tuition.",
};

export const revalidate = 300;

export default async function Page({ searchParams }: { searchParams: { u?: string } }) {
  const { universities } = await getToolData();
  const initial = (searchParams.u ?? "").split(",").filter(Boolean);
  return (
    <ToolPage
      href="/tools/compare"
      title="Compare universities"
      intro="Pick up to three institutions to see them side by side: what kind of school each is, where it is, how many programmes it offers at each level and how many are taught in English."
      note={<p>Counts and fees come from the programmes listed on SwisSchools. Fees are per year in francs where the university publishes them; most public universities charge a flat fee per semester.</p>}
    >
      <CompareTool universities={universities.filter((u) => u.programmes > 0)} initial={initial} />
    </ToolPage>
  );
}
