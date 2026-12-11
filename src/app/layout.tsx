import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Fraunces } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AuthProvider from "@/components/AuthProvider";

// The approved design demo: Fraunces italic as the display face against
// Plus Jakarta Sans for everything else.
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://swisschools.com"),
  title: {
    default: "SwisSchools — Study in Switzerland",
    template: "%s | SwisSchools",
  },
  description:
    "Explore Swiss universities, English-taught programmes, entry requirements, tuition, scholarships and the student visa. Free counselling for international students.",
  openGraph: {
    title: "SwisSchools — Study in Switzerland",
    description:
      "Your guide to higher education in Switzerland: universities, programmes, costs, scholarships and visas.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${fraunces.variable}`}>
      <body>
        <AuthProvider>
          <Header />
          <main className="min-h-[60vh]">{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
