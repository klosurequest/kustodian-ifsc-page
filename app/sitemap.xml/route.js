// Sitemap. For a small directory we serve ONE flat <urlset> (the most robust,
// universally-parsed form). Once the enriched set crosses the 50k per-file limit
// (after full IFSC enrichment), this auto-switches to a <sitemapindex> pointing
// at numbered chunks served by app/sitemaps/[id]. Implemented as an explicit
// Route Handler (deterministic in dev and prod).

import { enrichedCodes } from "@/lib/ifsc-directory";

const SITE = process.env.SITE_URL || "https://kustodian.life";
export const PER_SITEMAP = 45000; // under the 50k hard limit
export const revalidate = 86400; // refresh daily

const xml = (body) => new Response(body, { headers: { "Content-Type": "application/xml" } });

function urlset(codes) {
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    codes
      .map((c) => `  <url><loc>${SITE}/ifsc/${c}</loc><changefreq>yearly</changefreq><priority>0.5</priority></url>`)
      .join("\n") +
    `\n</urlset>\n`
  );
}

export async function GET() {
  // Only enriched (substantial) pages are advertised to Google.
  const codes = enrichedCodes();

  // Small site → a single flat sitemap, no extra fetch hop.
  if (codes.length <= PER_SITEMAP) return xml(urlset(codes));

  // Large site → a sitemap index over numbered chunks.
  const chunks = Math.ceil(codes.length / PER_SITEMAP);
  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    Array.from({ length: chunks }, (_, i) => `  <sitemap><loc>${SITE}/sitemaps/${i}</loc></sitemap>`).join("\n") +
    `\n</sitemapindex>\n`;
  return xml(body);
}
