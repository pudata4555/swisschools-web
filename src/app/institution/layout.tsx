import type { Metadata } from "next";
import InstitutionShell from "./shell";

export const metadata: Metadata = { title: { default: "Institution portal", template: "%s | SwisSchools Institution" }, robots: { index: false, follow: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <InstitutionShell>{children}</InstitutionShell>;
}
