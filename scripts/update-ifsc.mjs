// Refreshes the local IFSC dataset from the installed `ifsc` package into
// data/ifsc/, and records the version. Run after `npm i ifsc@latest`
// (the `npm run update-ifsc` script chains both).
//
// Schedule this (cron / Claude /schedule) to keep the dataset current with
// Razorpay's releases — they publish updates as banks merge or branches change.

import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const pkg = require("ifsc/package.json");
const srcDir = path.dirname(require.resolve("ifsc/package.json")) + "/src";
const outDir = path.join(process.cwd(), "data", "ifsc");

const files = ["IFSC.json", "banknames.json", "banks.json", "sublet.json", "custom-sublets.json"];

mkdirSync(outDir, { recursive: true });
for (const f of files) {
  try {
    copyFileSync(path.join(srcDir, f), path.join(outDir, f));
  } catch (e) {
    console.warn(`skip ${f}: ${e.message}`);
  }
}

const version = { version: pkg.version, updatedAt: new Date().toISOString(), source: "razorpay/ifsc npm package" };
writeFileSync(path.join(outDir, "VERSION.json"), JSON.stringify(version, null, 2));
console.log(`IFSC dataset updated to v${pkg.version} (${files.length} files) → data/ifsc/`);
