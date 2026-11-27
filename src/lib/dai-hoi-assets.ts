// Brand images of the "Đại hội Thể thao toàn quốc lần thứ X - 2026" theme (public/assets/dai-hoi-x-2026/), cut from the
// official identity PDF. Spread into <img {...DAI_HOI_IMG.logo} />. Catalogue and where to use: docs/design-tokens.md,
// section "Theme Đại hội X - 2026".

const BASE = "/assets/dai-hoi-x-2026";

export interface BrandImage {
  src: string;
  width: number;
  height: number;
  alt: string;
}

export const DAI_HOI_IMG = {
  /** Navy text on transparent background: needs a white chip on dark screens. */
  logo: { src: `${BASE}/logo.png`, width: 520, height: 286, alt: "Logo Đại hội Thể thao toàn quốc lần thứ X - 2026, Thành phố Hồ Chí Minh" },
  emblem: { src: `${BASE}/emblem.png`, width: 180, height: 204, alt: "Biểu trưng Đại hội Thể thao toàn quốc lần thứ X" },
  /** Round sport icon (white disc, coloured ring). */
  jujitsu: { src: `${BASE}/icon-jujitsu.png`, width: 293, height: 293, alt: "Biểu tượng môn Jujitsu của Đại hội Thể thao toàn quốc lần thứ X" },
} satisfies Record<string, BrandImage>;

/** Link-preview images (1200×630 PNG) for og:image / twitter:image; the key is the page they belong to. */
export const DAI_HOI_OG = {
  default: { src: `${BASE}/og/mac-dinh.png`, width: 1200, height: 630, alt: "ViMMA, hệ thống thi đấu Jujitsu tại Đại hội Thể thao toàn quốc lần thứ X - 2026" },
  schedule: { src: `${BASE}/og/lich-thi-dau.png`, width: 1200, height: 630, alt: "Lịch thi đấu Jujitsu theo sàn, Đại hội Thể thao toàn quốc lần thứ X - 2026" },
  bracket: { src: `${BASE}/og/bang-dau.png`, width: 1200, height: 630, alt: "Bảng đấu Jujitsu, Đại hội Thể thao toàn quốc lần thứ X - 2026" },
  results: { src: `${BASE}/og/ket-qua.png`, width: 1200, height: 630, alt: "Kết quả và huy chương Jujitsu, Đại hội Thể thao toàn quốc lần thứ X - 2026" },
} satisfies Record<string, BrandImage>;

const MEDAL_NAME = { 1: "vàng", 2: "bạc", 3: "đồng" } as const;
const MEDAL_FILE = { 1: "vang", 2: "bac", 3: "dong" } as const;

/** Medal face by rank (1 gold, 2 silver, 3 bronze), transparent PNG. Front carries the logo; back hangs from a ribbon loop. */
export function medalImage(rank: 1 | 2 | 3, side: "front" | "back" = "front"): BrandImage {
  const front = side === "front";
  return {
    src: `${BASE}/huy-chuong/${MEDAL_FILE[rank]}-${front ? "truoc" : "sau"}.png`,
    width: front ? 459 : 409,
    height: front ? 409 : 434,
    alt: `Huy chương ${MEDAL_NAME[rank]} Đại hội Thể thao toàn quốc lần thứ X${front ? "" : ", mặt sau"}`,
  };
}
