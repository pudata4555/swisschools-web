"use client";

import { useState } from "react";
import { openDocument } from "@/lib/documents";

/** A document's name that opens the file (with the login token) when clicked. */
export default function DocLink({ id, name, className = "" }: { id: number; name: string; className?: string }) {
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          openDocument(id).catch((e: Error) => setError(e.message));
        }}
        className={`text-left font-semibold text-navy underline-offset-2 hover:text-brand hover:underline ${className}`}
      >
        {name}
      </button>
      {error && <span role="alert" className="block text-[12px] font-semibold text-brand">{error}</span>}
    </>
  );
}
