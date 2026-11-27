// Bó dải màu Đại hội (đỏ, vàng, cyan, xanh, xanh lá, cam) bay từ góc trái dưới lên phải, mờ dần hai đầu: motif key visual.
// Dùng cho hero các màn theme Đại hội (/login, Dashboard BTC); vị trí, cỡ do class của màn quyết định.
import { useId } from "react";

const RIBBONS: { d: string; color: string; width: number }[] = [
  { d: "M-40 520 C 260 540, 560 400, 940 30", color: "var(--brand-red)", width: 26 },
  { d: "M-40 536 C 260 554, 560 434, 940 86", color: "var(--brand-yellow)", width: 22 },
  { d: "M-40 552 C 260 568, 560 468, 940 142", color: "var(--brand-cyan)", width: 18 },
  { d: "M-40 568 C 260 582, 560 502, 940 198", color: "var(--brand-blue)", width: 18 },
  { d: "M-40 584 C 260 596, 560 536, 940 254", color: "var(--brand-green)", width: 16 },
  { d: "M-40 600 C 260 610, 560 570, 940 310", color: "var(--brand-orange)", width: 28 },
];

// Vệt sáng mảnh chạy giữa các dải, như ánh đèn trên key visual.
const STREAKS = ["M-40 528 C 260 547, 560 417, 940 58", "M-40 576 C 260 589, 560 519, 940 226", "M-40 592 C 260 603, 560 553, 940 282"];

// Màu qua style vì thuộc tính SVG không đọc biến CSS. id gradient/mask/filter lấy từ useId để hai bó trên cùng trang không đè nhau.
export function DaiHoiRibbons({ className }: { className: string }) {
  const id = `dh${useId().replace(/[^\w-]/g, "")}`;
  const fade = `${id}fade`;
  const mask = `${id}mask`;
  const glow = `${id}glow`;
  return (
    <svg className={className} viewBox="0 0 900 620" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={fade} x1="0" x2="1">
          <stop offset="0" style={{ stopColor: "var(--white)", stopOpacity: 0 }} />
          <stop offset=".22" style={{ stopColor: "var(--white)" }} />
          <stop offset=".88" style={{ stopColor: "var(--white)" }} />
          <stop offset="1" style={{ stopColor: "var(--white)", stopOpacity: 0 }} />
        </linearGradient>
        <mask id={mask}>
          <rect width="900" height="620" fill={`url(#${fade})`} />
        </mask>
        <filter id={glow} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <g mask={`url(#${mask})`} fill="none" strokeLinecap="round">
        <path d="M-40 560 C 260 575, 560 485, 940 170" filter={`url(#${glow})`} style={{ stroke: "var(--brand-cyan)", strokeWidth: 46, opacity: 0.5 }} />
        {RIBBONS.map((r) => (
          <path key={r.d} d={r.d} style={{ stroke: r.color, strokeWidth: r.width }} />
        ))}
        {STREAKS.map((d) => (
          <path key={d} d={d} style={{ stroke: "var(--white)", strokeWidth: 1.4, opacity: 0.55 }} />
        ))}
      </g>
    </svg>
  );
}
