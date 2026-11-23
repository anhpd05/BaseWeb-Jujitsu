import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Hostinger caps threads per account: avoid spawning one build worker per CPU.
  experimental: { cpus: 1 },
  // Self-contained server bundle for the Docker image only (Dockerfile sets DOCKER_BUILD); Hostinger keeps `next start`.
  output: process.env.DOCKER_BUILD ? "standalone" : undefined,
  // Chỉ khi `next dev`: /api/* đi qua Next tới gateway thật, để cookie refresh của admin (SameSite=Strict) là cookie
  // của chính localhost. Production gọi thẳng NEXT_PUBLIC_API_URL, không qua máy chủ Next.
  async rewrites() {
    const proxyTarget = process.env.DEV_API_PROXY_TARGET;
    if (process.env.NODE_ENV !== "development" || !proxyTarget) return [];
    return [{ source: "/api/:path*", destination: `${proxyTarget.replace(/\/+$/, "")}/api/:path*` }];
  },
};

export default nextConfig;
