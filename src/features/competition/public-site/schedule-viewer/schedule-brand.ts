import { DAI_HOI_IMG, type BrandImage } from "@/lib/dai-hoi-assets";

// Bộ nhận diện của màn Lịch thi đấu: logo, dòng tên giải, dải lụa, vạch màu và màu sàn của Đại hội X - 2026.
export interface IScheduleBrand {
  logo: BrandImage;
  /** Bản gọn cho điện thoại. */
  emblem: BrandImage;
  /** Dòng tên giải dưới nhãn BTC; `accent` (môn) tô vàng. */
  gamesName: { main: string; accent: string };
  /** Vạch màu mỏng đầu băng hero và dưới tab ngày đang chọn. */
  stripe: string;
  /** Màu sàn theo thứ tự sàn trong ngày, xoay vòng; `ink` là màu chữ trên ô "SÀN n" (đạt tương phản AA). */
  matColors: { bg: string; ink: string }[];
}

// Cả web theo theme Đại hội nên màn lịch chỉ có một bộ nhận diện, không chọn theo giải như MMA.
export const SCHEDULE_BRAND: IScheduleBrand = {
  logo: DAI_HOI_IMG.logo,
  emblem: DAI_HOI_IMG.emblem,
  gamesName: { main: "Đại hội Thể thao toàn quốc lần thứ X năm 2026", accent: "Môn Jujitsu" },
  stripe: "var(--sv-spectrum)",
  matColors: [
    { bg: "var(--mat-1)", ink: "var(--sv-mat-ink)" },
    { bg: "var(--mat-2)", ink: "var(--white)" },
    { bg: "var(--mat-3)", ink: "var(--sv-mat-ink)" },
    { bg: "var(--mat-4)", ink: "var(--sv-mat-ink)" },
    { bg: "var(--mat-5)", ink: "var(--sv-mat-ink)" },
    { bg: "var(--mat-6)", ink: "var(--sv-mat-ink)" },
  ],
};
