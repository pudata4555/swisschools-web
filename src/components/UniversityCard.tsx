import Link from "next/link";
import type { University } from "@/lib/types";
import { clean } from "@/lib/format";

function stripHtml(html?: string): string {
  if (!html) return "";
  return clean(html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " "));
}

export default function UniversityCard({ u, count }: { u: University; count?: number }) {
  const name = clean(u.universityName);
  const blurb = stripHtml(u.description).slice(0, 110);
  return (
    <Link href={`/universities/${u._id}`} className="group block">
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-paper">
        {u.universityImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={u.universityImage}
            alt={name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="grid h-full place-items-center font-display text-4xl font-light italic text-navy/30">
            {name.charAt(0)}
          </div>
        )}
        {typeof count === "number" && count > 0 && (
          <span className="absolute left-3 top-3 rounded-sm bg-white/95 px-2 py-1 text-[11px] font-semibold text-navy">
            {count} programme{count === 1 ? "" : "s"}
          </span>
        )}
      </div>
      <h3 className="mt-4 font-display text-[17px] font-light italic leading-snug text-navy">
        <span className="bg-gradient-to-r from-brand to-brand bg-[length:0%_2px] bg-left-bottom bg-no-repeat transition-[background-size] duration-300 group-hover:bg-[length:100%_2px]">
          {name}
        </span>
      </h3>
      {blurb && <p className="mt-1.5 line-clamp-2 text-sm text-ink-muted">{blurb}…</p>}
    </Link>
  );
}
