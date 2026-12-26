import type { Metadata } from "next";
import ToolPage from "@/components/tools/ToolPage";
import ProfileQuiz from "@/components/tools/ProfileQuiz";
import { getToolData } from "@/lib/api";
import { getToolRules, reviewLine } from "@/lib/tool-rules";

export const metadata: Metadata = {
  title: "Profile Evaluation: Which Swiss Programmes Fit You?",
  description: "Seven questions about your level, subject, budget, marks and English score, then a shortlist of Swiss programmes and where you stand.",
};

export const revalidate = 300;

export default async function Page() {
  const [{ programmes }, rules] = await Promise.all([getToolData(), getToolRules()]);
  const reviewed = reviewLine(rules);
  return (
    <ToolPage
      href="/tools/profile-evaluation"
      title="Profile evaluation"
      intro="Seven quick questions. At the end you'll see programmes from our catalogue that fit your answers, where you stand at each kind of school, and you can ask a counsellor to review it."
      note={<><p>Shortlists come from the programmes listed on SwisSchools. Fees are shown where the university publishes them; programmes without a listed fee appear after those with one.</p>{reviewed && <p className="mt-3">{reviewed}</p>}</>}
    >
      <ProfileQuiz programmes={programmes} rules={rules} />
    </ToolPage>
  );
}
