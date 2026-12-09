// Hình học dải lụa key visual Đại hội, dùng chung cho SVG tĩnh (ViewerRibbons) và lớp WebGL (ViewerHeroFx). Một nguồn
// số liệu: sửa đường cong ở đây thì vệt sáng vẫn chạy đúng trong lòng dải.

// Một điểm (đơn vị viewBox).
export type Pt = readonly [number, number];
// Bezier bậc ba: điểm đầu, 2 điểm điều khiển, điểm cuối.
export type Curve = readonly [Pt, Pt, Pt, Pt];

// Một dải lụa: màu gradient (tên token CSS: mép trái mờ dần, giữa, mép phải) và hai mép trên, dưới cùng chiều trái → phải.
export interface IRibbonBand {
  id: string;
  stops: readonly [string, string, string];
  top: Curve;
  bottom: Curve;
}

// SVG dùng preserveAspectRatio="xMaxYMid slice"; shader phải tính đúng phép này để khớp.
export const RIBBON_VIEW = { w: 1440, h: 480 } as const;

// Token màu nét sáng mảnh (SVG tô trắng, vệt sáng three.js dùng màu này).
export const RIBBON_STREAK_TOKEN = "--sv-rb-streak";

// 5 dải lụa đỏ, cam, vàng, xanh lá, xanh lơ.
export const RIBBON_BANDS: readonly IRibbonBand[] = [
  {
    id: "r",
    stops: ["--brand-orange", "--state-live", "--sv-rb-red"],
    top: [
      [560, 300],
      [840, 255],
      [1130, 160],
      [1470, -20],
    ],
    bottom: [
      [590, 330],
      [870, 300],
      [1150, 196],
      [1470, 16],
    ],
  },
  {
    id: "o",
    stops: ["--brand-yellow", "--sv-rb-amber", "--brand-orange"],
    top: [
      [380, 470],
      [760, 420],
      [1080, 270],
      [1470, 50],
    ],
    bottom: [
      [420, 500],
      [770, 462],
      [1100, 310],
      [1470, 96],
    ],
  },
  {
    id: "y",
    stops: ["--sv-rb-yellow", "--brand-yellow", "--sv-rb-yellow-hi"],
    top: [
      [260, 500],
      [680, 470],
      [1040, 335],
      [1470, 130],
    ],
    bottom: [
      [300, 520],
      [700, 500],
      [1060, 372],
      [1470, 156],
    ],
  },
  {
    id: "g",
    stops: ["--brand-green", "--brand-green", "--sv-rb-green-hi"],
    top: [
      [160, 520],
      [600, 500],
      [1000, 405],
      [1470, 205],
    ],
    bottom: [
      [190, 540],
      [620, 522],
      [1010, 440],
      [1470, 232],
    ],
  },
  {
    id: "c",
    stops: ["--brand-cyan", "--brand-cyan", "--sv-rb-cyan-hi"],
    top: [
      [700, 520],
      [980, 470],
      [1240, 345],
      [1470, 270],
    ],
    bottom: [
      [740, 540],
      [990, 505],
      [1250, 395],
      [1470, 320],
    ],
  },
];

// Hai nét sáng mảnh vắt qua các dải.
export const RIBBON_STREAKS: readonly Curve[] = [
  [
    [520, 420],
    [860, 380],
    [1160, 240],
    [1470, 90],
  ],
  [
    [760, 470],
    [1040, 420],
    [1260, 300],
    [1470, 210],
  ],
];

const pt = (p: Pt) => `${p[0]} ${p[1]}`;

// Đường SVG của một bezier.
export const curvePath = (c: Curve) => `M${pt(c[0])} C ${pt(c[1])} ${pt(c[2])} ${pt(c[3])}`;

// Đường SVG khép kín của một dải: mép trên trái → phải, rồi mép dưới đi ngược về.
export const bandPath = (b: IRibbonBand) =>
  `${curvePath(b.top)} L ${pt(b.bottom[3])} C ${pt(b.bottom[2])} ${pt(b.bottom[1])} ${pt(b.bottom[0])} Z`;
