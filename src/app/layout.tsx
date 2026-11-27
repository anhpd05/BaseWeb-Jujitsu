import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";
import "@/styles/hover.css";
import { SITE_URL } from "@/lib/navigation";
import { DEFAULT_OPEN_GRAPH, WEBSITE_JSON_LD } from "@/lib/seo";

const barlow = Barlow({
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-barlow",
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: ["600", "700", "800"],
  style: ["normal", "italic"],
  variable: "--font-barlow-condensed",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "ViMMA · Hệ thống thi đấu Jujitsu",
  description: "Quản lý giải, đăng ký VĐV, sơ đồ, lịch sàn và kết quả cho giải Jujitsu.",
  openGraph: DEFAULT_OPEN_GRAPH,
  twitter: { card: "summary_large_image" },
};

// ui-check-ignore-next: <meta name="theme-color"> needs a literal colour; keep it equal to --ground in src/styles/tokens.css.
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0B0B0C", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${barlow.variable} ${barlowCondensed.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBSITE_JSON_LD).replace(/</g, "\\u003c") }} />
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
