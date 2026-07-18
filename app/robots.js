const SITE = process.env.SITE_URL || "https://kustodian.life";

export default function robots() {
  return {
    // The public SEO asset is the IFSC directory. Keep the API out of the index
    // so only the content pages compete for crawl budget.
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/"],
    },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
