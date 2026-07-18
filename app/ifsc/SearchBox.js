"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// The human-facing lookup. Note: this drives a USER to a real /ifsc/<CODE> URL —
// it is NOT how the pages get indexed. Google indexes the per-code URLs directly
// from the sitemap; this box is just convenience for visitors.
export default function SearchBox() {
  const router = useRouter();
  const [code, setCode] = useState("");

  function go(e) {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (c.length === 11) router.push(`/ifsc/${c}`);
  }

  return (
    <form onSubmit={go} className="mt-6 flex gap-2">
      <input
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="e.g. HDFC0000001"
        maxLength={11}
        className="flex-1 rounded-lg border border-slate-300 px-4 py-2 font-mono uppercase"
      />
      <button className="rounded-lg bg-sky-700 px-5 py-2 font-medium text-white hover:bg-sky-800">
        Look up
      </button>
    </form>
  );
}
