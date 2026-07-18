# IFSC Directory — Page Template & Data Plan

A public IFSC lookup directory on our site (like bankifsccode.com) to pull
organic search traffic. **One page template → ~177,000 unique pages**, one per
IFSC code, each filled from a shared dataset. This doc covers: the data we'll
fetch, the page layout, what makes each page unique, and how the template fills.

---

## 1. The data — what we fetch and join

We already own the full **177k IFSC spine** (every valid code in India). We join
it with RBI's official branch detail to make each page substantial.

| Source | Link | What it gives us |
|---|---|---|
| **RBI (official)** | https://www.rbi.org.in/scripts/neft.aspx | Authoritative bank-wise IFSC Excel sheets — the source of truth. |
| **razorpay/ifsc (ready-to-use)** | https://github.com/razorpay/ifsc | The same RBI data, already scraped + cleaned into one full-detail dataset (branch, address, city, district, state, MICR, contact, NEFT/RTGS/IMPS/UPI flags). **Public domain.** |

**Plan:** the RBI page is the origin, but processing ~100 per-bank Excel files
by hand is wasteful. The razorpay/ifsc release **is** that RBI data, already
assembled — and it's the same project our offline validator uses, so it's
consistent. We **join it to our database on the IFSC code**: our DB contributes
the IFSC + our own merger/validity intelligence; the RBI dataset contributes the
branch detail. Result: one complete record per page.

---

## 2. What the user sees — page layout

URL pattern: `kustodian.life/ifsc/HDFC0000001`

```
┌────────────────────────────────────────────────────────────────┐
│ India › HDFC Bank › Maharashtra › Mumbai › Andheri West         │  ← breadcrumbs (internal links)
│                                                                  │
│ HDFC Bank — Andheri West Branch                                  │  ← H1 (unique per page)
│ IFSC Code: HDFC0000001                                           │
│                                                                  │
│ ⚠ This bank merged into <successor> — this IFSC may fail.        │  ← UNIQUE merger banner (only if merged)
│                                                                  │
│ ┌──────────────────────┬───────────────────────────────────┐    │
│ │ IFSC Code            │ HDFC0000001                       │    │
│ │ Bank / Branch        │ HDFC Bank — Andheri West          │    │
│ │ Address              │ 123 SV Road, Andheri West…        │    │  ← real RBI
│ │ City / District      │ Mumbai, Mumbai Suburban           │    │     branch data
│ │ State                │ Maharashtra                       │    │
│ │ MICR Code            │ 400240002                         │    │
│ │ Contact              │ 022-12345678                      │    │
│ │ Supports             │ NEFT, RTGS, IMPS, UPI             │    │
│ └──────────────────────┴───────────────────────────────────┘    │
│                                                                  │
│ Frequently Asked Questions                                       │  ← UNIQUE (text built from this row)
│  Q: Is HDFC0000001 still valid?                                  │
│  A: Yes — active for HDFC Bank, Andheri West branch.            │
│  Q: Which bank and branch does HDFC0000001 belong to?           │
│  Q: What is the MICR code for this branch?                      │
│                                                                  │
│ Other HDFC Bank branches in Mumbai Suburban                      │  ← UNIQUE internal links
│  • Bandra West — HDFC0000234                                     │
│  • Powai — HDFC0001102                                           │
│  • Juhu — HDFC0000891                                            │
│                                                                  │
│ [hidden] JSON-LD structured data → enables Google rich results   │
└────────────────────────────────────────────────────────────────┘
```

---

## 3. What makes every page unique (avoids "thin/duplicate" SEO penalty)

Google ignores pages that are just a template with one value swapped. These four
elements give each page genuinely different, useful content:

1. **Merger banner** — *our* differentiator. No competitor warns "this bank
   merged, this IFSC may fail." Comes from our own intelligence.
2. **FAQ** — sentences generated from *this row's* real fields, so the prose
   differs on every page.
3. **Sibling-branch links** — other branches of the same bank in the same
   district. Adds substance *and* links the 177k pages into a crawlable web.
4. **JSON-LD structured data** — lets Google show rich results for the page.

Plus a **unique `<title>` and meta description** per page (built from the
bank/branch/city), which is one of the strongest on-page SEO signals.

---

## 4. How the template fills (logic)

There is **one** template file. When a request comes in for an IFSC URL, the
**server** looks up that code, fills the blanks, renders finished HTML, and
caches it.

```js
// app/ifsc/[code]/page.js  — runs on the SERVER, once per URL, output cached

function buildPage(code) {
  const b = lookup(code);                 // 1. JOIN our DB ⨝ RBI dataset, key = IFSC
  if (!b) return notFound();              //    → {bank, branch, address, micr, city,
                                          //       district, state, flags, merged?, successor?}

  // 2. UNIQUE title/meta — no two pages identical
  title = `${b.bank} ${b.branch} IFSC Code: ${b.ifsc} — ${b.city}`;

  // 3. UNIQUE FAQ — generated from THIS row's real values
  faqs = [
    q(`Is ${b.ifsc} still valid?`,
      b.merged ? `${b.bank} merged into ${b.successor}; this IFSC may fail.`
               : `Yes — active for ${b.bank}, ${b.branch}.`),
    q(`Which bank and branch?`, `${b.bank}, ${b.branch}, ${b.city}, ${b.state}.`),
    q(`MICR code?`, `${b.micr}.`),
  ];

  // 4. INTERNAL LINKS — other branches, same bank + district
  siblings = lookupSiblings(b.bank, b.district, exclude = b.ifsc);

  // 5. FILL the template + JSON-LD, return HTML
  return render(template, { b, faqs, siblings, jsonLd(b) });
}

export const revalidate = 2592000;   // built on first request, cached ~1 month (ISR)
```

**In plain terms:** one template, filled per-IFSC on the server, rendered to real
HTML, and cached. 177k distinct, content-rich URLs from a single file — that's
the SEO asset.

---

## 5. Why this (and not a search box) earns SEO

A search box that fetches a result when the user types lives at **one** URL and
shows content only **after** a click — Googlebot doesn't type or click, so it
sees nothing to index. SEO needs **one crawlable URL per IFSC** with the content
already in the server-rendered HTML. That's what this template produces: 177k
real pages Google can find, crawl, and rank.
