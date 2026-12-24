import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";
import PageIntro, { Stone } from "@/components/PageIntro";

export const metadata: Metadata = {
  title: "Contact & Free Counselling",
  description: "Book free counselling for studying in Switzerland. Contact SwisSchools by phone, email or WhatsApp, or ask for a callback.",
};

const WAYS = [
  { k: "WhatsApp", v: "Chat with a counsellor", href: "https://wa.me/41783336264" },
  { k: "Phone", v: "+41 78 333 62 64", href: "tel:+41783336264" },
  { k: "Email", v: "contact@swisschools.com", href: "mailto:contact@swisschools.com" },
];

export default function ContactPage() {
  return (
    <>
      <PageIntro label="Contact" title="Book free counselling">
        <p>Tell us what you want to study and where you are now. A counsellor will come back with the next steps for your shortlist, your costs and your visa. It costs nothing.</p>
      </PageIntro>

      <Stone>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
          <div className="grid gap-4">
            {WAYS.map((w) => (
              <a key={w.k} href={w.href} className="group block rounded-2xl bg-white p-6" style={{ border: "1px solid #E8EEF6" }} {...(w.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                <p className="text-[12.5px] font-semibold" style={{ color: "var(--red)" }}>{w.k}</p>
                <p className="mt-1 font-display text-2xl font-light italic text-navy group-hover:text-brand">{w.v}</p>
              </a>
            ))}
            <div className="rounded-2xl p-6" style={{ background: "#092759", color: "#fff" }}>
              <p className="font-display text-xl font-light italic">Prefer a call back?</p>
              <p className="mt-2 text-[14px]" style={{ color: "rgba(255,255,255,.82)" }}>
                Send the form with your phone or WhatsApp number and we&apos;ll call you, usually within one working day.
              </p>
            </div>
          </div>
          <div>
            <h2 className="font-display text-3xl font-light italic text-navy">Send us a message</h2>
            <div className="mt-5"><ContactForm /></div>
          </div>
        </div>
      </Stone>
    </>
  );
}
