import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    "/*": [
      "./prisma/db/custom.db",
      "./prisma/sqlite-client/libquery_engine-rhel-openssl-3.0.x.so.node",
    ],
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // https://vercel.com/docs/nextjs
  // https://vercel.com/docs/concepts/functions/edge-functions
  // vercelAnalytics: process.env.VERCEL_ENABLE_ANALYTICS === '1',
};

export default nextConfig;
