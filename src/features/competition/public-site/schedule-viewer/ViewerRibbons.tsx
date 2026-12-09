import { RIBBON_BANDS, RIBBON_STREAKS, RIBBON_VIEW, bandPath, curvePath } from "./ribbon-geometry";

// Dải lụa trang trí băng hero, phỏng theo key visual Đại hội: SVG tĩnh, aria-hidden. Chuyển động nằm ở ViewerHeroFx để máy
// không WebGL hoặc bật giảm chuyển động vẫn thấy đủ dải. Màu SVG qua `style` vì thuộc tính stopColor không đọc var().
export default function ViewerRibbons() {
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full opacity-50 md:opacity-100"
      viewBox={`0 0 ${RIBBON_VIEW.w} ${RIBBON_VIEW.h}`}
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
    >
      <defs>
        {RIBBON_BANDS.map((b) => (
          <linearGradient key={b.id} id={`sv-rb-${b.id}`} x1="0" x2="1">
            <stop offset="0" style={{ stopColor: `var(${b.stops[0]})`, stopOpacity: 0 }} />
            <stop offset=".55" style={{ stopColor: `var(${b.stops[1]})` }} />
            <stop offset="1" style={{ stopColor: `var(${b.stops[2]})` }} />
          </linearGradient>
        ))}
        <linearGradient id="sv-rb-streak" x1="0" x2="1">
          <stop offset="0" style={{ stopColor: "var(--white)", stopOpacity: 0 }} />
          <stop offset=".8" style={{ stopColor: "var(--white)", stopOpacity: 0.85 }} />
          <stop offset="1" style={{ stopColor: "var(--white)", stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      <g opacity=".9">
        {RIBBON_BANDS.map((b) => (
          <path key={b.id} d={bandPath(b)} fill={`url(#sv-rb-${b.id})`} />
        ))}
      </g>
      <g stroke="url(#sv-rb-streak)" strokeWidth="1.5" fill="none" opacity=".7">
        {RIBBON_STREAKS.map((c, i) => (
          <path key={i} d={curvePath(c)} />
        ))}
      </g>
    </svg>
  );
}
