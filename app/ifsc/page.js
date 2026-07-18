import Link from "next/link";
import SearchBox from "./SearchBox";
import { totalBranchCount, enrichedCodes, enrichedCount, getBranch } from "@/lib/ifsc-directory";

export const metadata = {
  title: "IFSC Code Directory — Find Any Bank Branch in India | Kustodian",
  description:
    "Look up any IFSC code in India. Bank, branch, MICR and payment support — " +
    "with merger alerts for codes that may no longer work.",
  alternates: { canonical: "/ifsc" },
};

// A few well-known codes as crawlable entry points into the directory.
const FEATURED = [
  ["HDFC0000001", "HDFC Bank"],
  ["SBIN0000001", "State Bank of India"],
  ["ICIC0000001", "ICICI Bank"],
  ["UTIB0000001", "Axis Bank"],
  ["PUNB0000001", "Punjab National Bank"],
  ["CNRB0000001", "Canara Bank"],
];

export default function IFSCIndex() {
  const total = totalBranchCount().toLocaleString("en-IN");
  const enriched = enrichedCount().toLocaleString("en-IN");
  // A few real, enriched branches to browse straight away.
  const samples = enrichedCodes()
    .slice(0, 8)
    .map(getBranch)
    .filter((b) => b && b.branch);

  return (
    <main className="mx-auto max-w-2xl px-5 py-12">
      <h1 className="text-3xl font-bold text-slate-900">IFSC Code Directory</h1>
      <p className="mt-3 text-slate-600">
        Find the bank, branch, MICR code and payment support for any of{" "}
        <strong>{total}</strong> IFSC codes in India — with alerts when a code
        belongs to a bank that has merged.
      </p>
      <p className="mt-1 text-sm text-slate-400">
        {enriched} branches enriched with full detail so far (indexable); the rest
        carry validity + merger status.
      </p>

      <SearchBox />

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-slate-900">Popular banks</h2>
        <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {FEATURED.map(([code, name]) => (
            <li key={code}>
              <Link href={`/ifsc/${code}`} className="text-sky-700 hover:underline">
                {name} <span className="font-mono text-sm text-slate-500">({code})</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {samples.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">Sample branches (real detail)</h2>
          <ul className="mt-3 space-y-1">
            {samples.map((b) => (
              <li key={b.ifsc}>
                <Link href={`/ifsc/${b.ifsc}`} className="text-sky-700 hover:underline">
                  {b.bankName} — {b.branch}
                  <span className="font-mono text-sm text-slate-500"> ({b.ifsc})</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
