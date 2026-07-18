// IFSC validation — fully OFFLINE and local, so it scales to any number of
// users with zero external API calls.
//
//   • Validity        → the bundled Razorpay `ifsc` dataset (data/ifsc/*).
//   • Bank name        → data/ifsc/banknames.json (offline).
//   • Simulated change → data/ifsc-overrides.json (the editable "test" file:
//                        anything listed there is force-flagged invalid).
//
// The live Razorpay API is NOT used for validity. It is only available as an
// optional enrichment for branch/city detail on a single lookup.

import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const IFSC = require("ifsc"); // offline validate() backed by the local dataset

const DATA_DIR = path.join(process.cwd(), "data");

// Bank-name map is static — load once.
let _bankNames = null;
function bankNames() {
  if (!_bankNames) {
    _bankNames = JSON.parse(readFileSync(path.join(DATA_DIR, "ifsc", "banknames.json"), "utf8"));
  }
  return _bankNames;
}

// Overrides are the demo "test file" — re-read every call so edits take effect
// immediately without a restart.
function overrides() {
  try {
    const o = JSON.parse(readFileSync(path.join(DATA_DIR, "ifsc-overrides.json"), "utf8"));
    return {
      prefixes: (o.invalidPrefixes || []).map((p) => String(p).toUpperCase()),
      codes: (o.invalidCodes || []).map((c) => String(c).toUpperCase()),
    };
  } catch {
    return { prefixes: [], codes: [] };
  }
}

// Known merged-bank prefixes → plain-language explanation.
export const MERGED_BANKS = {
  ANDB: "Andhra Bank merged into Union Bank of India (2020)",
  CORP: "Corporation Bank merged into Union Bank of India (2020)",
  ORBC: "Oriental Bank of Commerce merged into Punjab National Bank (2020)",
  SYNB: "Syndicate Bank merged into Canara Bank (2020)",
  ALLA: "Allahabad Bank merged into Indian Bank (2020)",
  DENA: "Dena Bank merged into Bank of Baroda (2019)",
  VIJB: "Vijaya Bank merged into Bank of Baroda (2019)",
};

export function explainInvalid(ifsc, fromOverride) {
  if (fromOverride) return "Flagged by the latest IFSC update — this branch code is no longer valid.";
  const code = (ifsc || "").toUpperCase();
  const prefix = code.slice(0, 4);
  if (MERGED_BANKS[prefix]) return MERGED_BANKS[prefix];
  return "This branch code is no longer active — likely a bank merger or a closed branch.";
}

export function bankNameFor(ifsc) {
  const code = (ifsc || "").toUpperCase().slice(0, 4);
  return bankNames()[code] || null;
}

export function maskAccount(accountNumber) {
  if (!accountNumber) return null;
  const s = String(accountNumber);
  return s.length > 4 ? `••••${s.slice(-4)}` : s;
}

// The core offline check. Returns { valid, source, reason }.
export function validateLocal(ifsc) {
  const code = (ifsc || "").trim().toUpperCase();
  if (!code) return { valid: false, source: "empty", reason: "No IFSC code on file for this account." };

  const ov = overrides();
  if (ov.codes.includes(code) || ov.prefixes.includes(code.slice(0, 4))) {
    return { valid: false, source: "override", reason: explainInvalid(code, true) };
  }

  const valid = IFSC.validate(code);
  return { valid, source: "dataset", reason: valid ? null : explainInvalid(code, false) };
}

// Build a drift report for a list of bank entries — all offline, instant.
// Each entry: { bankName?, ifsc, accountNumber?, accountStatus?, accountExists? }
export function buildReport(entries) {
  const banks = entries.map((entry) => {
    const ifsc = (entry.ifsc || "").trim().toUpperCase();
    const { valid, reason } = validateLocal(ifsc);

    const storedValid =
      entry.accountExists !== false &&
      (!entry.accountStatus || String(entry.accountStatus).toLowerCase() !== "invalid");

    return {
      bankName: entry.bankName || bankNameFor(ifsc) || null,
      ifsc: ifsc || null,
      accountNumber: maskAccount(entry.accountNumber),
      liveStatus: ifsc ? (valid ? "valid" : "invalid") : "unknown",
      changed: storedValid !== valid,
      issue: reason,
    };
  });

  const total = banks.length;
  const valid = banks.filter((b) => b.liveStatus === "valid").length;
  const invalid = banks.filter((b) => b.liveStatus === "invalid").length;
  const changesDetected = banks.filter((b) => b.changed).length;

  return { checkedAt: new Date().toISOString(), banks, summary: { total, valid, invalid, changesDetected } };
}

// Optional single-code enrichment via the live API (branch/city). Used only on
// demand for one lookup — never in bulk. Never throws.
export async function enrichDetail(ifsc) {
  try {
    const res = await fetch(`https://ifsc.razorpay.com/${encodeURIComponent(ifsc)}`);
    if (res.status !== 200) return null;
    const d = await res.json();
    return [d.BANK, d.BRANCH, d.CITY].filter(Boolean).join(" — ") || null;
  } catch {
    return null;
  }
}
