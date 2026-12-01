import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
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
