import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Hostinger caps threads per account: avoid spawning one build worker per CPU.
  experimental: { cpus: 1 },
};

export default nextConfig;
