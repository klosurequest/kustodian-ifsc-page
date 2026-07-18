/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // The IFSC pages + sitemaps read the bundled datasets in /data/ifsc via fs at
  // request time. On serverless hosts (Vercel) those files only ship into a
  // function's bundle if traced explicitly — otherwise the page 500s with
  // ENOENT. Pin the data dir to every route that reads it.
  experimental: {
    outputFileTracingIncludes: {
      "/ifsc/[code]": ["./data/ifsc/**"],
      "/ifsc": ["./data/ifsc/**"],
      "/sitemap.xml": ["./data/ifsc/**"],
      "/sitemaps/[id]": ["./data/ifsc/**"],
      "/api/ifsc/**": ["./data/ifsc/**"],
    },
  },
};

export default nextConfig;
