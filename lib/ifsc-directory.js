// Read-only data layer for the public IFSC directory (SEO pages).
//
// STAGE 1 (now): everything is built from the dataset we already OWN — the
//   ~177k-code "spine": which codes are valid (data/ifsc/IFSC.json), the bank
//   name (banknames.json), and bank-level payment flags (banks.json). Plus our
//   own merger intelligence (MERGED_BANKS from lib/ifsc).
//
// STAGE 2 (drop-in later — the "join"): obtain RBI per-branch detail and write
//   it to data/ifsc/branch-detail.json as { [IFSC]: { branch, address, city,
//   district, state, contact, micr, neft, rtgs, imps } }. getBranch() merges it
//   in automatically. NO changes to the page template are needed.
//
// Source for the Stage-2 file: RBI NEFT sheets (rbi.org.in/scripts/neft.aspx)
// or the razorpay/ifsc full dataset (github.com/razorpay/ifsc) — joined on IFSC.

import { readFileSync } from "node:fs";
import path from "node:path";
import { MERGED_BANKS } from "./ifsc";

const DIR = path.join(process.cwd(), "data", "ifsc");
const read = (f) => JSON.parse(readFileSync(path.join(DIR, f), "utf8"));

// Loaded once per server process.
let _spine, _bankNames, _bankMeta, _detail, _codes;
const spine = () => (_spine ||= read("IFSC.json"));
const bankNames = () => (_bankNames ||= read("banknames.json"));
const bankMeta = () => (_bankMeta ||= read("banks.json"));

// Optional Stage-2 enrichment. Absent today → null (pages still render).
function detail() {
  if (_detail === undefined) {
    try {
      _detail = read("branch-detail.json");
    } catch {
      _detail = null;
    }
  }
  return _detail;
}

// Full IFSC from a bank code + a branch entry. Branch entries are numeric for
// normal branches (zero-padded to 6) or short strings for sublet branches.
function reconstruct(bankCode, n) {
  return typeof n === "number"
    ? `${bankCode}0${String(n).padStart(6, "0")}`
    : `${bankCode}0${n}`;
}

// One record per page. Returns null for any code not in our dataset.
export function getBranch(input) {
  const code = String(input || "").trim().toUpperCase();
  if (code.length !== 11 || code[4] !== "0") return null;

  const bankCode = code.slice(0, 4);
  const branchCode = code.slice(5);
  const list = spine()[bankCode];
  if (!list) return null;

  const exists = /^\d+$/.test(branchCode)
    ? list.includes(parseInt(branchCode, 10))
    : list.includes(branchCode);
  if (!exists) return null;

  const meta = bankMeta()[bankCode] || {};
  const d = (detail() && detail()[code]) || null; // Stage-2 fields, if present

  return {
    ifsc: code,
    bankCode,
    bankName: bankNames()[bankCode] || bankCode,
    valid: true,
    merged: MERGED_BANKS[bankCode] || null, // explanation string, or null
    upi: d ? !!d.upi : !!meta.upi,
    swift: d?.swift || null,
    micr: d?.micr || meta.micr || null,
    // --- Stage-2 enrichment (null until branch-detail.json exists) ---
    branch: d?.branch || null,
    address: d?.address || null,
    city: d?.city || null,
    district: d?.district || null,
    state: d?.state || null,
    contact: d?.contact || null,
    // NEFT/RTGS/IMPS are effectively universal; trust detail when we have it.
    neft: d ? !!d.neft : true,
    rtgs: d ? !!d.rtgs : true,
    imps: d ? !!d.imps : true,
    enriched: !!d,
  };
}

// Other branches of the same bank — internal links that make each page
// substantial and weave the 177k pages into a crawlable web. Stage 2 upgrades
// "same bank" to "same bank in the same district".
export function listSiblings(bankCode, excludeCode, limit = 8) {
  const list = spine()[bankCode] || [];
  const enriched = [];
  const thin = [];
  for (const n of list) {
    const code = reconstruct(bankCode, n);
    if (code === excludeCode) continue;
    const d = detail()?.[code];
    const row = { ifsc: code, branch: d?.branch || null, city: d?.city || null };
    // Prefer enriched siblings: they're indexable, so internal links from this
    // page flow equity to pages Google will actually keep. Thin codes only
    // backfill if there aren't enough enriched ones.
    if (d) enriched.push(row);
    else if (thin.length < limit) thin.push(row);
    if (enriched.length >= limit) break;
  }
  return [...enriched, ...thin].slice(0, limit);
}

// Every valid IFSC, materialized once — for the sitemap and static params.
export function allCodes() {
  if (!_codes) {
    const s = spine();
    const out = [];
    for (const bankCode of Object.keys(s)) {
      for (const n of s[bankCode]) out.push(reconstruct(bankCode, n));
    }
    _codes = out;
  }
  return _codes;
}

export function totalBranchCount() {
  return allCodes().length;
}

// Codes that have REAL branch detail joined in (data/ifsc/branch-detail.json).
// Only these are indexable + listed in the sitemap — so Google is never asked to
// index thin, un-enriched pages (which would hurt domain quality).
export function enrichedCodes() {
  const d = detail();
  return d ? Object.keys(d) : [];
}

export function enrichedCount() {
  return enrichedCodes().length;
}
