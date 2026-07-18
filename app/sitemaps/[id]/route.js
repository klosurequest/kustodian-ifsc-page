// One sitemap chunk: up to 45k IFSC URLs. Referenced by /sitemap.xml (the index).

import { enrichedCodes } from "@/lib/ifsc-directory";
import { PER_SITEMAP } from "../../sitemap.xml/route";

const SITE = process.env.SITE_URL || "https://kustodian.life";
export const revalidate = 86400;

export async function GET(_req, { params }) {
  const id = Number(params.id);
  const codes = enrichedCodes();
  if (!Number.isInteger(id) || id < 0 || id * PER_SITEMAP >= codes.length) {
    return new Response("Not found", { status: 404 });
  }
  const slice = codes.slice(id * PER_SITEMAP, id * PER_SITEMAP + PER_SITEMAP);
  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    slice
      .map((c) => `  <url><loc>${SITE}/ifsc/${c}</loc><changefreq>yearly</changefreq><priority>0.5</priority></url>`)
      .join("\n") +
    `\n</urlset>\n`;
  return new Response(body, { headers: { "Content-Type": "application/xml" } });
}
