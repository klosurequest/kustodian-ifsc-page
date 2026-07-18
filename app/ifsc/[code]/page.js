// ONE template → ~177k pages, one per IFSC code at /ifsc/<CODE>.
//
// Rendered on the SERVER on first request, then cached (ISR). Googlebot fetches
// the URL and gets finished HTML — that is what earns SEO. Read-only.

import { notFound } from "next/navigation";
import Link from "next/link";
import { getBranch, listSiblings } from "@/lib/ifsc-directory";

export const revalidate = 2592000; // re-generate at most monthly
export const dynamicParams = true; // any valid code renders on demand

// Build nothing up front — every page generates on first hit and is then cached.
export function generateStaticParams() {
  return [];
}

const SITE = process.env.SITE_URL || "https://kustodian.life";

export async function generateMetadata({ params }) {
  const b = getBranch(params.code);
  if (!b) {
    return { title: "IFSC code not found — Kustodian", robots: { index: false } };
  }
  const where = b.city ? ` in ${b.city}, ${b.state}` : "";
  return {
    title: `${b.bankName} ${b.ifsc} IFSC Code${b.city ? ` — ${b.city}` : ""}`,
    description:
      `IFSC code ${b.ifsc} belongs to ${b.bankName}${where}. ` +
      `${b.merged ? "⚠ This bank has merged — verify the successor code. " : ""}` +
      `MICR ${b.micr || "—"}. Supports NEFT, RTGS, IMPS${b.upi ? ", UPI" : ""}.`,
    alternates: { canonical: `/ifsc/${b.ifsc}` },
    // Domain-safety: only ask Google to index pages with real branch detail.
    // Un-enriched (thin) pages are noindex until Stage-2 data is joined in.
    robots: b.enriched ? undefined : { index: false, follow: true },
  };
}

function supports(b) {
  return [b.neft && "NEFT", b.rtgs && "RTGS", b.imps && "IMPS", b.upi && "UPI"]
    .filter(Boolean)
    .join(", ");
}

// FAQ text is generated from THIS branch's real fields, so every page's prose
// differs — that is what keeps pages out of "thin/duplicate content" territory.
function buildFaqs(b) {
  return [
    {
      q: `Is ${b.ifsc} a valid IFSC code?`,
      a: b.merged
        ? `${b.merged} Transfers using ${b.ifsc} may fail — use the successor bank's code for this branch.`
        : `Yes. ${b.ifsc} is an active IFSC code for ${b.bankName}${
            b.branch ? `, ${b.branch} branch` : ""
          }.`,
    },
    {
      q: `Which bank does the IFSC code ${b.ifsc} belong to?`,
      a: `${b.ifsc} belongs to ${b.bankName}${
        b.city ? `, ${b.branch || "branch"} in ${b.city}, ${b.state}` : ""
      }.`,
    },
    {
      q: `What payment modes does this branch support?`,
      a: `This branch supports ${supports(b)}.${
        b.micr ? ` Its MICR code is ${b.micr}.` : ""
      }`,
    },
  ];
}

export default function IFSCPage({ params }) {
  const b = getBranch(params.code);
  if (!b) notFound();

  const faqs = buildFaqs(b);
  const siblings = listSiblings(b.bankCode, b.ifsc, 8);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BankOrCreditUnion",
        name: b.branch ? `${b.bankName} — ${b.branch}` : b.bankName,
        identifier: b.ifsc,
        ...(b.address ? { address: b.address } : {}),
        ...(b.city ? { areaServed: b.city } : {}),
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  const rows = [
    ["IFSC Code", b.ifsc],
    ["Bank", b.bankName],
    b.branch && ["Branch", b.branch],
    b.address && ["Address", b.address],
    (b.city || b.district) && ["City / District", [b.city, b.district].filter(Boolean).join(", ")],
    b.state && ["State", b.state],
    b.micr && ["MICR Code", b.micr],
    b.swift && ["SWIFT Code", b.swift],
    b.contact && ["Contact", b.contact],
    ["Supports", supports(b)],
  ].filter(Boolean);

  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Breadcrumbs — internal links + crawl path */}
      <nav className="text-sm text-slate-500 mb-4">
        <Link href="/ifsc" className="hover:underline">IFSC Directory</Link>
        <span className="mx-2">›</span>
        <span>{b.bankName}</span>
        {b.state && (
          <>
            <span className="mx-2">›</span>
            <span>{b.state}</span>
          </>
        )}
      </nav>

      <h1 className="text-2xl font-bold text-slate-900">
        {b.bankName} — {b.branch || `Branch ${b.ifsc.slice(5)}`}
      </h1>
      <p className="mt-1 text-lg text-slate-600">IFSC Code: <span className="font-mono">{b.ifsc}</span></p>

      {/* Our differentiator — merger warning no competitor surfaces */}
      {b.merged && (
        <div className="mt-5 rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-900">
          ⚠ {b.merged} This IFSC may no longer work — verify the successor bank's code before using it.
        </div>
      )}

      <table className="mt-6 w-full border-collapse text-sm">
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k} className="border-b border-slate-100">
              <td className="py-2 pr-4 font-medium text-slate-500 w-44 align-top">{k}</td>
              <td className="py-2 text-slate-900">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {!b.enriched && (
        <p className="mt-3 text-xs text-slate-400">
          Branch address detail is being added to the directory.
        </p>
      )}

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-slate-900">Frequently asked questions</h2>
        <dl className="mt-3 space-y-4">
          {faqs.map((f) => (
            <div key={f.q}>
              <dt className="font-medium text-slate-800">{f.q}</dt>
              <dd className="mt-1 text-slate-600">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      {siblings.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-semibold text-slate-900">Other {b.bankName} branches</h2>
          <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {siblings.map((s) => (
              <li key={s.ifsc}>
                <Link href={`/ifsc/${s.ifsc}`} className="text-sky-700 hover:underline font-mono text-sm">
                  {s.branch ? `${s.branch} — ${s.ifsc}` : s.ifsc}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
