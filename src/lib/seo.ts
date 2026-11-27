import type { Metadata } from "next";
import { DAI_HOI_OG, type BrandImage } from "@/lib/dai-hoi-assets";
import { PUBLIC_PAGES, SITE_URL } from "@/lib/navigation";

// Single source for the public-facing SEO text: page metadata, llms.txt and JSON-LD all read from here.

export const SITE_NAME = "ViMMA · Jujitsu Đại hội X - 2026";
export const SITE_SUMMARY = "Lịch thi đấu theo sàn, bảng đấu và kết quả huy chương môn Jujitsu tại Đại hội Thể thao toàn quốc lần thứ X - 2026.";

interface PublicPageSeo {
  title: string;
  description: string;
  /** Short label for llms.txt. */
  note: string;
  image: BrandImage;
}

// Keyed by path; every entry of PUBLIC_PAGES must have one (publicPageSeo throws otherwise, so the build catches drift).
const PUBLIC_PAGE_SEO: Record<string, PublicPageSeo> = {
  "/lich-thi-dau": {
    title: "Lịch thi đấu Jujitsu · ViMMA",
    description: "Xem lịch thi đấu Jujitsu theo từng sàn tại Đại hội Thể thao toàn quốc lần thứ X - 2026.",
    note: "Lịch thi đấu môn Jujitsu theo từng sàn.",
    image: DAI_HOI_OG.schedule,
  },
  "/bang-dau": {
    title: "Bảng đấu Jujitsu · ViMMA",
    description: "Xem bảng đấu các nội dung Jujitsu tại Đại hội Thể thao toàn quốc lần thứ X - 2026.",
    note: "Bảng đấu (sơ đồ thi đấu) các nội dung Jujitsu.",
    image: DAI_HOI_OG.bracket,
  },
  "/ket-qua": {
    title: "Kết quả Jujitsu · ViMMA",
    description: "Xem kết quả và huy chương các nội dung Jujitsu tại Đại hội Thể thao toàn quốc lần thứ X - 2026.",
    note: "Kết quả và huy chương các nội dung Jujitsu.",
    image: DAI_HOI_OG.results,
  },
};

export function publicPageSeo(path: string): PublicPageSeo {
  const seo = PUBLIC_PAGE_SEO[path];
  if (!seo) throw new Error(`Missing SEO entry for public page ${path}`);
  return seo;
}

/** Entries of PUBLIC_PAGES with their absolute URL, in PUBLIC_PAGES order. */
export const publicPageList = () => PUBLIC_PAGES.map((path) => ({ path, url: `${SITE_URL}${path}`, ...publicPageSeo(path) }));

const image = ({ src, width, height, alt }: BrandImage) => ({ url: src, width, height, alt });

export const DEFAULT_OPEN_GRAPH = {
  type: "website",
  siteName: SITE_NAME,
  locale: "vi_VN",
  images: [image(DAI_HOI_OG.default)],
} satisfies NonNullable<Metadata["openGraph"]>;

/** Page metadata for a public page. openGraph replaces the root one wholesale, so it repeats siteName/type/locale. */
export function publicPageMetadata(path: string): Metadata {
  const { title, description, image: og } = publicPageSeo(path);
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { ...DEFAULT_OPEN_GRAPH, title, description, url: path, images: [image(og)] },
    twitter: { card: "summary_large_image", title, description, images: [image(og)] },
  };
}

/** WebSite structured data for the root layout. */
export const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: SITE_URL,
  inLanguage: "vi",
  description: SITE_SUMMARY,
};
