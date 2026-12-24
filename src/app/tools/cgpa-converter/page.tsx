import type { Metadata } from "next";
import ToolPage from "@/components/tools/ToolPage";
import CgpaConverter from "@/components/tools/CgpaConverter";

export const metadata: Metadata = {
  title: "CGPA and Percentage to Swiss Grade Converter",
  description: "Convert an Indian CGPA or percentage to a percentage and an approximate Swiss 1–6 grade, and see what it means for Swiss Master's admission.",
};

export default function Page() {
  return (
    <ToolPage
      href="/tools/cgpa-converter"
      title="CGPA converter"
      intro="Turn your CGPA into a percentage the way Indian universities do, and see roughly where it sits on the Swiss 1–6 scale, where 4 is a pass and 6 the top grade."
      note={
        <>
          <p>
            The Swiss grade uses a straight-line conversion: your mark above the pass mark, spread across 4 to 6. It is an
            approximation. Swiss universities assess your transcript themselves, usually alongside your university&apos;s
            reputation and how well your subjects match the programme.
          </p>
          <p className="mt-3">
            For the percentage, use the formula your university prints on its marksheet or transcript. If it gives none,
            CGPA × 9.5 is the one most often accepted.
          </p>
        </>
      }
    >
      <CgpaConverter />
    </ToolPage>
  );
}
