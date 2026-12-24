import type { Metadata } from "next";
import ToolPage from "@/components/tools/ToolPage";
import CostCalculator from "@/components/CostCalculator";

export const metadata: Metadata = {
  title: "Cost Calculator (CHF / INR)",
  description: "Estimate the yearly cost of studying in Switzerland — tuition, living and insurance — in CHF and Indian Rupees.",
};

export default function Page() {
  return (
    <ToolPage
      href="/tools/cost-calculator"
      title="Cost calculator"
      intro="Your yearly budget in francs and rupees. Change the figures to match your programme and city."
    >
      <CostCalculator />
    </ToolPage>
  );
}
