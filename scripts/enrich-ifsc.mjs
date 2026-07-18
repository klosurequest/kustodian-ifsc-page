// Stage-2 "join": pull REAL per-branch detail (branch name, address, city,
// district, state, MICR, SWIFT, contact, payment flags) from the public Razorpay
// IFSC API and write it to data/ifsc/branch-detail.json, keyed by IFSC.
//
// The directory's data layer (lib/ifsc-directory.js) merges this file in
// automatically — enriched codes become indexable; the rest stay noindex.
//
// Usage:
//   node scripts/enrich-ifsc.mjs                       # demo sample (featured banks)
//   node scripts/enrich-ifsc.mjs --prefixes HDFC,SBIN --per 200
//   node scripts/enrich-ifsc.mjs --codes HDFC0000001,CORP0000920
//   node scripts/enrich-ifsc.mjs --force               # refetch existing
//
// Read-only w.r.t. user data — this only writes the public directory dataset.

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const DIR = path.join(process.cwd(), "data", "ifsc");
const OUT = path.join(DIR, "branch-detail.json");
const API = "https://ifsc.razorpay.com/";
const CONCURRENCY = 8;

const spine = JSON.parse(readFileSync(path.join(DIR, "IFSC.json"), "utf8"));

// Default demo set: a slice of well-known banks + the merged-bank examples.
const DEFAULT_PREFIXES = ["HDFC", "SBIN", "ICIC", "UTIB", "PUNB", "CNRB"];
const DEFAULT_PER = 80;
const EXTRA_CODES = ["CORP0000920", "SYNB0005000", "HDFC0000001", "ICIC0000001"];

function arg(name) {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : null;
}
const FORCE = process.argv.includes("--force");

function reconstruct(bankCode, n) {
  return typeof n === "number" ? `${bankCode}0${String(n).padStart(6, "0")}` : `${bankCode}0${n}`;
}

// Build the list of codes to enrich.
function targetCodes() {
  const codesArg = arg("--codes");
  if (codesArg) return codesArg.split(",").map((c) => c.trim().toUpperCase());

  // --limit N : take up to N codes spread ACROSS ALL banks (round-robin), so the
  // enriched set is diverse (many banks/cities) — the realistic shape for testing
  // how Google crawls/indexes the directory at scale without duplicate-collapsing.
  const limit = Number(arg("--limit") || 0);
  if (limit > 0) {
    const banks = Object.keys(spine);
    const out = [];
    for (let round = 0; out.length < limit; round++) {
      let added = 0;
      for (const b of banks) {
        const list = spine[b];
        if (round < list.length) {
          out.push(reconstruct(b, list[round]));
          added++;
          if (out.length >= limit) break;
        }
      }
      if (added === 0) break; // every bank exhausted
    }
    return out;
  }

  const prefixes = (arg("--prefixes")?.split(",") || DEFAULT_PREFIXES).map((p) => p.trim().toUpperCase());
  const per = Number(arg("--per") || DEFAULT_PER);
  const out = [];
  for (const p of prefixes) {
    const list = spine[p] || [];
    for (const n of list.slice(0, per)) out.push(reconstruct(p, n));
  }
  for (const c of EXTRA_CODES) if (!out.includes(c)) out.push(c);
  return out;
}

const clean = (v) => {
  const s = String(v ?? "").trim();
  return !s || s.toUpperCase() === "NA" ? null : s;
};

// Tidy the run-together RBI address. The raw RBI string crams tokens together
// ("...KHAR WEST MUMBAI MAHARASHTRA400 052", no space after commas), which reads
// badly on the page and looks low-quality to Google. Normalise spacing.
function tidyAddress(a) {
  const s = clean(a);
  if (!s) return null;
  return s
    .replace(/,(?=\S)/g, ", ")        // space after a comma
    .replace(/([a-z])([A-Z])/g, "$1 $2") // camel-run boundary (wordWord)
    .replace(/([A-Za-z])(\d)/g, "$1 $2") // letter→digit (MAHARASHTRA400)
    .replace(/(\d)([A-Za-z])/g, "$1 $2") // digit→letter
    .replace(/\s{2,}/g, " ")
    .trim();
}

async function fetchOne(code) {
  try {
    const res = await fetch(API + encodeURIComponent(code), { signal: AbortSignal.timeout(12000) });
    if (!res.ok) return null;
    const d = await res.json();
    return {
      branch: clean(d.BRANCH),
      address: tidyAddress(d.ADDRESS),
      city: clean(d.CITY),
      district: clean(d.DISTRICT),
      state: clean(d.STATE),
      contact: clean(d.CONTACT),
      micr: clean(d.MICR),
      swift: clean(d.SWIFT),
      neft: !!d.NEFT,
      rtgs: !!d.RTGS,
      imps: !!d.IMPS,
      upi: !!d.UPI,
    };
  } catch {
    return null;
  }
}

// Simple concurrency pool.
async function run() {
  const existing = (() => {
    try {
      return JSON.parse(readFileSync(OUT, "utf8"));
    } catch {
      return {};
    }
  })();

  const all = targetCodes();
  const todo = FORCE ? all : all.filter((c) => !existing[c]);
  console.log(`Target ${all.length} codes; fetching ${todo.length} (skipping ${all.length - todo.length} cached).`);

  let done = 0,
    ok = 0;
  let cursor = 0;
  async function worker() {
    while (cursor < todo.length) {
      const code = todo[cursor++];
      const rec = await fetchOne(code);
      done++;
      if (rec) {
        existing[code] = rec;
        ok++;
      }
      if (done % 50 === 0 || done === todo.length) {
        process.stdout.write(`\r  ${done}/${todo.length} fetched (${ok} ok)`);
        writeFileSync(OUT, JSON.stringify(existing, null, 0)); // checkpoint
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  writeFileSync(OUT, JSON.stringify(existing, null, 0));
  console.log(`\nDone. ${Object.keys(existing).length} branches in ${path.relative(process.cwd(), OUT)}.`);
}

run();
