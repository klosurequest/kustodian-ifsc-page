# kustodian-ifsc-page

Public **IFSC directory** — one page per IFSC code, built for organic search
(like bankifsccode.com). A single Next.js page template renders ~177,000 unique
pages, one for every valid IFSC code in India, each filled from a bundled
dataset. The goal is SEO: pull search traffic to Kustodian.

> Status: this tool was built and then put on hold. This branch (`Krishna`) is
> the carved-out standalone version, lifted out of the internal
> `kustodian-dashboard` app so it can live and deploy on its own.

## What's here

| Path | What it is |
|---|---|
| `app/ifsc/page.js` | Directory index + search box |
| `app/ifsc/[code]/page.js` | The per-code page template (the ~177k pages) |
| `app/api/ifsc/check/route.js` | Offline IFSC validation endpoint |
| `app/sitemap.xml/` + `app/sitemaps/[id]/` | Sitemap (auto-splits past 45k URLs) |
| `app/robots.js` | Exposes the directory, keeps everything else out of the index |
| `lib/ifsc-directory.js` | Joins the IFSC spine to RBI branch detail |
| `lib/ifsc.js` | Offline validation + merged-bank intelligence |
| `data/ifsc/` | The bundled datasets (spine + branch detail) |
| `scripts/update-ifsc.mjs`, `scripts/enrich-ifsc.mjs` | Refresh / enrich the data |
| `docs/IFSC_PAGE_TEMPLATE.md` | The page-template and data plan |

The site root (`/`) redirects to `/ifsc`; the `/ifsc/<CODE>` URL shape is baked
into the canonicals, sitemap, and internal links.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000  ->  redirects to /ifsc
```

Optional env:

- `SITE_URL` — canonical/sitemap base (defaults to `https://kustodian.life`).
- `GOOGLE_SITE_VERIFICATION` — renders the Search Console verification meta.

## Data

The dataset is the razorpay/ifsc release (RBI's official data, cleaned and
public domain) joined to our IFSC spine on the code. See
`docs/IFSC_PAGE_TEMPLATE.md` for the full data plan and page layout.
