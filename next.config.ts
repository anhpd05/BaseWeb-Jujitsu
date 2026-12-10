import type { NextConfig } from "next";

// `next dev` chặn tài nguyên dev khi trang mở bằng host khác localhost (điện thoại giám định vào http://<IP LAN>:3010).
// FE và venue cùng chạy trên laptop sân nên host của NEXT_PUBLIC_VENUE_URL chính là IP LAN cần cho phép.
const venueUrl = process.env.NEXT_PUBLIC_VENUE_URL;
const venueHost = venueUrl ? new URL(venueUrl).hostname : "";

const nextConfig: NextConfig = {
  allowedDevOrigins: venueHost && venueHost !== "localhost" ? [venueHost] : [],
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
