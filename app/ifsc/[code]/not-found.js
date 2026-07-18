import Link from "next/link";

export default function IFSCNotFound() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-16 text-center">
      <h1 className="text-2xl font-bold text-slate-900">IFSC code not found</h1>
      <p className="mt-3 text-slate-600">
        We couldn&apos;t find that IFSC code in the directory. It may be mistyped or
        no longer in use.
      </p>
      <Link href="/ifsc" className="mt-6 inline-block text-sky-700 hover:underline">
        ← Back to the IFSC directory
      </Link>
    </main>
  );
}
