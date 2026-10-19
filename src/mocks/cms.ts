// Legacy CMS / PRO / commerce dataset (admin role and PRO tournaments). Deterministic sample data from the design.
import { formatDateTime, pad2 } from "@/lib/format";

export type ProAthlete = {
  id: number;
  full_name: string;
  nickname: string;
  birth_year: number;
  gender: "Nam" | "Nữ";
  weight_class: string;
  rank: number;
  club: string;
  nationality: string;
  height_cm: number;
  weight_kg: number;
  reach_cm: number;
  w: number;
  l: number;
  d: number;
  updated: string;
};

export type ProMatch = { id: string; order: number; red: ProAthlete; blue: ProAthlete; wc: string; status: "FINISHED" | "SCHEDULED"; win: "RED" | "BLUE" | null; method: string };
export type ProEvent = { id: number; name: string; league_id: number; league: string; start: string; location: string; address: string; status: "UPCOMING" | "ENDED"; matches: ProMatch[] };
export type CmsLeague = { id: number; name: string; updated: string };
export type CmsRanking = { wc: string; list: number[]; unranked: number[] };
export type CmsAdmin = { username: string; full_name: string; role: string; desc: string; active: boolean; created: string };
export type CmsPermission = { id: number; name: string; method: string; on: boolean };
export type CmsRole = { id: number; name: string; perms: { mod: string; items: CmsPermission[] }[]; root?: boolean; viewOnly?: boolean };
export type CmsVariant = { name: string; qty: number; price: number; display: number; sold: number; active: boolean };
export type CmsProduct = { id: number; name: string; price: number; display: number; rating: number; sold: number; views: number; active: boolean; tag: string; updated: string; variants: CmsVariant[] };
export type CmsOrder = {
  code: string;
  customer: string;
  phone: string;
  items: { name: string; qty: number; price: number }[];
  ship: number;
  payment: string;
  address: string;
  status: string;
  created: string;
  vtp: string;
  reason: string;
  total: number;
};
export type CmsVideo = { id: number; title: string; cat: string; active: boolean; featured: boolean; order: number; publish: string; created: string; views: number; url: string };

export type CmsData = {
  athletes: ProAthlete[];
  leagues: CmsLeague[];
  proEvents: ProEvent[];
  rankings: CmsRanking[];
  admins: CmsAdmin[];
  roles: CmsRole[];
  products: CmsProduct[];
  orders: CmsOrder[];
  videos: CmsVideo[];
  weightClasses: string[];
};

let cms: CmsData | null = null;

/** Single CMS dataset per browser tab (admin screens edit it in place; PRO tournaments read it). */
export function getCms(): CmsData {
  if (cms) return cms;
  let s = 99;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const N = ["Võ sĩ A", "Võ sĩ B", "Võ sĩ C", "Võ sĩ D", "Võ sĩ E", "Võ sĩ F", "Võ sĩ G", "Võ sĩ H", "Võ sĩ I", "Võ sĩ K", "Võ sĩ L", "Võ sĩ M", "Võ sĩ N", "Võ sĩ P"];
  const NICK = ["The Tiger", "Iron Lotus", "Typhoon", "Silent Choke", "Red River", "Kite", "Bamboo", "Anchor", "Falcon", "Ox", "Lantern", "Comet", "Viper", "Granite"];
  const WC = ["Flyweight", "Bantamweight", "Featherweight", "Lightweight", "Welterweight"];
  const CL = ["CLB A", "CLB B", "CLB C", "CLB D"];
  const athletes: ProAthlete[] = N.map((n, i) => ({
    id: 7001 + i,
    full_name: n,
    nickname: NICK[i],
    birth_year: 1993 + (i % 9),
    gender: i % 5 === 4 ? "Nữ" : "Nam",
    weight_class: WC[i % 5],
    rank: (i % 7) + 1,
    club: CL[i % 4],
    nationality: i === 3 ? "Thái Lan" : "Việt Nam",
    height_cm: 165 + ((i * 3) % 20),
    weight_kg: 56 + ((i * 4) % 25),
    reach_cm: 168 + ((i * 5) % 22),
    w: 4 + ((i * 3) % 9),
    l: (i * 2) % 5,
    d: i % 3 === 0 ? 1 : 0,
    updated: `2026-10-${pad2(1 + i)}`,
  }));
  const leagues: CmsLeague[] = [
    { id: 31, name: "ViMMA Pro League", updated: "2026-09-20" },
    { id: 32, name: "Hệ thống giải TTTC", updated: "2026-10-01" },
    { id: 33, name: "Giải phong trào mở rộng", updated: "2026-08-11" },
  ];
  const proEvents: ProEvent[] = (
    [
      ["ViMMA Fight Night 12", 31, "2026-12-05T19:00", "Nhà thi đấu Quần Ngựa", "UPCOMING"],
      ["ViMMA Fight Night 11", 31, "2026-09-13T19:00", "Nhà thi đấu Phú Thọ", "ENDED"],
      ["Road to ViMMA Đà Nẵng", 33, "2026-11-29T18:00", "Cung Tiên Sơn", "UPCOMING"],
      ["ViMMA Fight Night 10", 31, "2026-06-21T19:00", "Nhà thi đấu Quần Ngựa", "ENDED"],
    ] as const
  ).map(([name, lg, start, loc, st], i) => ({
    id: 401 + i,
    name,
    league_id: lg,
    league: leagues.find((l) => l.id === lg)!.name,
    start: formatDateTime(start),
    location: loc,
    address: `Địa chỉ minh họa ${i + 1}`,
    status: st,
    matches: [0, 1, 2, 3].map((j) => ({
      id: `pm${i}${j}`,
      order: j + 1,
      red: athletes[(i * 3 + j) % 14],
      blue: athletes[(i * 3 + j + 5) % 14],
      wc: WC[(i + j) % 5],
      status: st === "ENDED" ? ("FINISHED" as const) : ("SCHEDULED" as const),
      win: st === "ENDED" ? (j % 2 ? ("BLUE" as const) : ("RED" as const)) : null,
      method: st === "ENDED" ? pick(["KO", "TKO", "SUB", "DECISION"]) : "",
    })),
  }));
  const rankings: CmsRanking[] = WC.map((w) => ({
    wc: w,
    list: athletes.filter((a) => a.weight_class === w).map((a) => a.id),
    unranked: athletes.filter((a) => a.weight_class !== w).slice(0, 3).map((a) => a.id),
  }));
  const admins: CmsAdmin[] = (
    [
      ["btc.admin", "Quản trị BTC", "BTC_ADMIN", "Toàn quyền nghiệp vụ giải", true, "2025-02-11"],
      ["cms.editor", "Biên tập nội dung", "EDITOR", "Video, VĐV PRO, xếp hạng", true, "2025-06-03"],
      ["shop.ops", "Vận hành cửa hàng", "COMMERCE", "Sản phẩm, đơn hàng", true, "2025-07-19"],
      ["viewer.01", "Người xem", "VIEWER", "Chỉ xem", false, "2026-01-05"],
      ["root", "Root", "ROOT", "Quyền gốc — không sửa được", true, "2024-12-01"],
    ] as const
  ).map(([username, full_name, role, desc, active, created]) => ({ username, full_name, role, desc, active, created }));
  const MOD: Record<string, string[]> = {
    "VĐV PRO": ["athlete.list", "athlete.create", "athlete.update", "athlete.delete"],
    "Giải & trận": ["event.list", "event.update", "match.update"],
    Video: ["video.list", "video.update"],
    "Sản phẩm": ["product.list", "product.update"],
    "Đơn hàng": ["order.list", "order.transition"],
  };
  const METH: Record<string, string> = { list: "GET", create: "POST", update: "PUT", delete: "DELETE", transition: "PATCH" };
  const mkRole = (id: number, name: string, onMods: string[], extra?: Partial<CmsRole>): CmsRole => ({
    id,
    name,
    perms: Object.keys(MOD).map((m) => ({ mod: m, items: MOD[m].map((p, k) => ({ id: 100 + id * 20 + k + m.length, name: p, method: METH[p.split(".")[1]], on: onMods.includes(m) })) })),
    ...extra,
  });
  const roles = [mkRole(1, "ROOT", Object.keys(MOD), { root: true }), mkRole(2, "BTC_ADMIN", ["Giải & trận"]), mkRole(3, "EDITOR", ["VĐV PRO", "Video"]), mkRole(4, "COMMERCE", ["Sản phẩm", "Đơn hàng"]), mkRole(5, "VIEWER", [], { viewOnly: true })];
  const products: CmsProduct[] = (
    [
      ["Võ phục Gi trắng thi đấu", 1250000, 1450000, 4.8, 312, 5400, true, "hot"],
      ["Đai màu tập luyện", 120000, 150000, 4.6, 980, 8800, true, "popular"],
      ["Găng MMA 4oz", 690000, 790000, 4.4, 154, 2100, true, "new"],
      ["Rashguard tay dài", 450000, 520000, 4.7, 233, 3100, true, ""],
      ["Bảo hộ răng", 90000, 110000, 4.2, 410, 1900, false, ""],
      ["Túi đựng võ phục", 350000, 390000, 4.5, 67, 900, true, "new"],
    ] as const
  ).map(([name, price, display, rating, sold, views, active, tag], i) => ({
    id: 601 + i,
    name,
    price,
    display,
    rating,
    sold,
    views,
    active,
    tag,
    updated: `2026-10-${pad2(2 + i)}`,
    variants: ["S", "M", "L"].map((v, j) => ({ name: v, qty: [0, 4, 23][(i + j) % 3], price, display, sold: ((sold / 3) | 0) - j * 3, active: !(i === 4 && j === 2) })),
  }));
  const ST = ["PAID", "APPROVED", "READY_TO_SHIP", "RETURN_REQUESTED", "APPROVED_RETURN", "RETURNED", "CANCELLED", "REFUNDED", "RETURN_REJECTED", "PAID"];
  const orders: CmsOrder[] = ST.map((st, i) => {
    const items = [{ name: products[i % 6].name, qty: 1 + (i % 2), price: products[i % 6].price }];
    const ship = 30000;
    return {
      code: `DH${260100 + i * 7}`,
      customer: `Khách hàng ${String.fromCharCode(65 + i)}`,
      phone: `09xx xxx ${pad2(10 + i)}0`,
      items,
      ship,
      payment: i % 3 ? "VNPAY" : "COD",
      address: `Địa chỉ minh họa số ${i + 1}`,
      status: st,
      created: `2026-10-${pad2(1 + i)}T1${i % 10}:2${i}`,
      vtp: ["READY_TO_SHIP", "RETURNED", "REFUNDED"].includes(st) ? `VTP${88000 + i}` : "",
      reason: st === "CANCELLED" ? "Khách đổi ý trước khi giao" : st === "RETURN_REJECTED" ? "Sản phẩm đã qua sử dụng" : "",
      total: items.reduce((n, x) => n + x.qty * x.price, 0) + ship,
    };
  });
  const videos: CmsVideo[] = (
    [
      ["Chung kết Ne-Waza 2025 — toàn trận", "Full fight", true, true],
      ["Highlight ViMMA FN 11", "Highlight", true, false],
      ["Hướng dẫn luật Duo System", "Hướng dẫn", true, true],
      ["Phỏng vấn nhà vô địch", "Phỏng vấn", false, false],
      ["Faceoff FN 12", "Faceoff", true, false],
      ["Kỹ thuật khóa tay cơ bản", "Hướng dẫn", true, false],
    ] as const
  ).map(([title, cat, active, featured], i) => ({ id: 801 + i, title, cat, active, featured, order: i + 1, publish: `2026-0${4 + i}-1${i}`, created: `2026-0${3 + i}-2${i}`, views: 1200 * (i + 1), url: `https://www.youtube.com/watch?v=MINHHOA${i}` }));
  cms = { athletes, leagues, proEvents, rankings, admins, roles, products, orders, videos, weightClasses: WC };
  return cms;
}
