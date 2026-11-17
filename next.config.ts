import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Hostinger caps threads per account: avoid spawning one build worker per CPU.
  experimental: { cpus: 1 },
  // Self-contained server bundle for the Docker image only (Dockerfile sets DOCKER_BUILD); Hostinger keeps `next start`.
  output: process.env.DOCKER_BUILD ? "standalone" : undefined,
};

export default nextConfig;
