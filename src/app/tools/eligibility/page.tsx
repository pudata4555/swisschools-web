import type { Metadata } from "next";
import Link from "next/link";
import ToolPage from "@/components/tools/ToolPage";
import EligibilityChecker from "@/components/tools/EligibilityChecker";
import { getToolRules, reviewLine } from "@/lib/tool-rules";

export const metadata: Metadata = {
  title: "Eligibility Checker for Swiss Universities",
  description: "See where your Indian marks and English test score stand at ETH and EPFL, cantonal universities, universities of applied sciences and hotel schools.",
};

export const revalidate = 60;

export default async function Page() {
  const rules = await getToolRules();
  const reviewed = reviewLine(rules);
  return (
    <ToolPage
      href="/tools/eligibility"
      title="Eligibility checker"
      intro="Enter your marks, your English score and any German or French. You'll see where you stand at each kind of Swiss institution, and what to do next."
      note={
        <>
          <p>
            This is guidance from our counsellors&apos; experience, not an admission decision. Every school sets its own
            requirements, and for Bachelor&apos;s entry the{" "}
            <a className="font-semibold text-navy underline decoration-[#E30510] decoration-2 underline-offset-4" href="https://www.swissuniversities.ch/en/topics/studying/admission-to-universities/countries" target="_blank" rel="noopener noreferrer">swissuniversities country list</a>{" "}
            decides which Indian school certificates are accepted. Check the programme page before you apply.
          </p>
          {reviewed && <p className="mt-3">{reviewed}</p>}
          <p className="mt-3">
            English scores from other tests are compared with IELTS using the tables on the{" "}
            <Link className="font-semibold text-navy underline decoration-[#E30510] decoration-2 underline-offset-4" href="/tools/english-score">English score converter</Link>.
          </p>
        </>
      }
    >
      <EligibilityChecker rules={rules} />
    </ToolPage>
  );
}
