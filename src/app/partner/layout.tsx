import type { Metadata } from "next";
import PartnerShell from "./shell";

export const metadata: Metadata = { title: { default: "Partner portal", template: "%s | SwisSchools Partner" }, robots: { index: false, follow: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <PartnerShell>{children}</PartnerShell>;
}
