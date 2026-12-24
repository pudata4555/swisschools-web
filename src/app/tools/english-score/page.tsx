import type { Metadata } from "next";
import ToolPage from "@/components/tools/ToolPage";
import EnglishConverter from "@/components/tools/EnglishConverter";

export const metadata: Metadata = {
  title: "IELTS, TOEFL and PTE Score Converter",
  description: "Convert between IELTS, the new TOEFL iBT 1–6 scale, the old 0–120 scale and PTE Academic, with CEFR levels, for Swiss university applications.",
};

const a = "font-semibold text-navy underline decoration-[#E30510] decoration-2 underline-offset-4";

export default function Page() {
  return (
    <ToolPage
      href="/tools/english-score"
      title="English score converter"
      intro="Swiss universities state their English requirement in one test, often IELTS or a CEFR level. See what your score equals on the others, including TOEFL's new 1–6 scale."
      note={
        <>
          <p>
            TOEFL tests taken from 21 January 2026 report a 1–6 score, with an estimated 0–120 score alongside until January
            2028. The TOEFL figures come from{" "}
            <a className={a} href="https://www.ets.org/toefl/test-takers/ibt/scores/understand-scores.html" target="_blank" rel="noopener noreferrer">ETS&apos;s published comparison tables</a>, and the PTE figures are{" "}
            <a className={a} href="https://www.pearsonpte.com/score-report" target="_blank" rel="noopener noreferrer">Pearson&apos;s minimum score for each IELTS band</a>.
          </p>
          <p className="mt-3">
            IELTS&apos;s own study puts each band a few PTE points higher (IELTS 6.5 at about PTE 59, 7.0 at about 66), and some
            universities use those figures. A comparison is approximate: when a programme names a test and a score, meet that.
          </p>
          <p className="mt-3">
            For reference, ETH Zurich asks Master&apos;s applicants for C1 English, such as IELTS 7.0 or TOEFL 100 (5 on the new scale).
          </p>
        </>
      }
    >
      <EnglishConverter />
    </ToolPage>
  );
}
