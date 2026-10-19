// CMS dataset (commerce / content / system screens of the admin role). Deterministic sample data, not wired to commerce/identity yet.
import { pad2 } from "@/lib/format";

export type CmsAdmin = { username: string; full_name: string; role: string; desc: string; active: boolean; created: string };
export type CmsPermission = { id: number; name: string; method: string; on: boolean };
export type CmsRole = { id: number; name: string; perms: { mod: string; items: CmsPermission[] }[]; root?: boolean };
export type CmsVariant = { name: string; qty: number; price: number; display: number; sold: number; active: boolean };
export type CmsProduct = { id: number; name: string; price: number; display: number; rating: number; sold: number; views: number; active: boolean; tag: string; updated: string; variants: CmsVariant[] };
/** Order status mirrors Docs `shop_orders` (saga 2); only commerce moves it (VNPay IPN / hold expiry). */
export type CmsOrder = {
  code: string;
  customer: string;
  phone: string;
  items: { name: string; qty: number; price: number }[];
  ship: number;
  /** Payment provider: VNPAY is the only one. */
  payment: "VNPAY";
  /** Docs `payments.provider_txn_ref` — empty until commerce records the IPN. */
  txnRef: string;
  address: string;
  status: string;
  created: string;
  reason: string;
  total: number;
};
/** Docs `articles/videos/banners` (competition content module): optional links to the shared event / athlete / match. */
export type CmsVideo = {
  id: number;
  title: string;
  cat: string;
  active: boolean;
  featured: boolean;
  order: number;
  publish: string;
  created: string;
  views: number;
  url: string;
  eventId: string | null;
  athleteId: number | null;
  matchId: string | null;
};

export type CmsData = {
  admins: CmsAdmin[];
  roles: CmsRole[];
  products: CmsProduct[];
  orders: CmsOrder[];
  videos: CmsVideo[];
};

let cms: CmsData | null = null;

/** Single CMS dataset per browser tab (admin screens edit it in place). */
export function getCms(): CmsData {
  if (cms) return cms;
  // Internal accounts (Docs identity `users` + `user_roles`). Fans are identity users too but never use the CMS.
  const admins: CmsAdmin[] = (
    [
      ["root", "Quản trị gốc", "SUPER_ADMIN", "Toàn quyền — vai gốc, không sửa quyền", true, "2024-12-01"],
      ["btc.admin", "Ban tổ chức", "ADMIN", "Tổ chức giải, nội dung, thương mại", true, "2025-02-11"],
      ["can.do", "Nhân viên cân đo", "STAFF", "Hồ sơ VĐV, chốt cân", true, "2025-06-03"],
      ["soat.ve", "Nhân viên soát vé", "STAFF", "Soát vé QR", true, "2025-07-19"],
      ["trongtai.chinh", "Trọng tài chính", "HEAD_REFEREE", "Mở trận, cấp PIN giám định", false, "2026-01-05"],
    ] as const
  ).map(([username, full_name, role, desc, active, created]) => ({ username, full_name, role, desc, active, created }));
  // Shared permission catalog (Docs 05 `libs/contracts/permissions`): id, method, grouped by owning service.
  // Announcements/videos are the content module of competition (Docs D14).
  const MOD: Record<string, [id: string, method: string][]> = {
    identity: [["ACCOUNT_READ", "GET"], ["ACCOUNT_ASSIGN_ROLE", "PUT"], ["ROLE_READ", "GET"], ["ROLE_UPDATE", "PUT"]],
    competition: [
      ["EVENT_READ", "GET"],
      ["EVENT_UPDATE", "PUT"],
      ["CLUB_UPDATE", "PUT"],
      ["ATHLETE_READ", "GET"],
      ["ATHLETE_CREATE", "POST"],
      ["ATHLETE_DELETE", "DELETE"],
      ["REGISTRATION_CREATE", "POST"],
      ["REGISTRATION_CONFIRM", "POST"],
      ["WEIGHIN_COMMIT", "POST"],
      ["BRACKET_UPDATE", "PUT"],
      ["SCHEDULE_PUBLISH", "POST"],
      ["REFEREE_ASSIGN", "PUT"],
      ["RESULT_RESOLVE", "POST"],
      ["CONTENT_UPDATE", "PUT"],
    ],
    scoring: [["MATCH_OPEN", "POST"], ["MATCH_SCORE_READ", "GET"], ["JUDGE_PIN_ISSUE", "POST"]],
    commerce: [["PRODUCT_READ", "GET"], ["PRODUCT_UPDATE", "PUT"], ["ORDER_READ", "GET"], ["TICKET_TYPE_UPDATE", "PUT"], ["TICKET_CHECKIN", "POST"], ["TICKET_REFUND", "POST"]],
  };
  let permId = 100;
  /** `grants`: whole modules or single permission ids switched on for the role. */
  const mkRole = (id: number, name: string, grants: string[], extra?: Partial<CmsRole>): CmsRole => ({
    id,
    name,
    perms: Object.keys(MOD).map((m) => ({ mod: m, items: MOD[m].map(([p, method]) => ({ id: permId++, name: p, method, on: grants.includes(m) || grants.includes(p) })) })),
    ...extra,
  });
  // Docs 02 `roles`: SUPER_ADMIN, ADMIN (BTC), STAFF (cân đo, soát vé), HEAD_REFEREE, FAN.
  const roles = [
    mkRole(1, "SUPER_ADMIN", Object.keys(MOD), { root: true }),
    mkRole(2, "ADMIN", ["competition", "commerce", "ACCOUNT_READ", "MATCH_SCORE_READ"]),
    mkRole(3, "STAFF", ["ATHLETE_READ", "ATHLETE_CREATE", "WEIGHIN_COMMIT", "TICKET_CHECKIN"]),
    mkRole(4, "HEAD_REFEREE", ["EVENT_READ", "MATCH_OPEN", "MATCH_SCORE_READ", "JUDGE_PIN_ISSUE"]),
    mkRole(5, "FAN", []),
  ];
  const products: CmsProduct[] = (
    [
      ["Võ phục Gi trắng thi đấu", 1250000, 1450000, 4.8, 312, 5400, true, "hot"],
      ["Đai màu tập luyện", 120000, 150000, 4.6, 980, 8800, true, "popular"],
      ["Găng tập kỹ thuật 4oz", 690000, 790000, 4.4, 154, 2100, true, "new"],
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
  // Docs saga 2: a shop order is only PENDING_PAYMENT → PAID (IPN ok) or → CANCELLED (IPN failed / 10-minute hold expired).
  const ST = ["PENDING_PAYMENT", "PAID", "CANCELLED", "PAID", "PAID", "PENDING_PAYMENT", "PAID", "CANCELLED", "PAID", "PAID", "CANCELLED", "PAID"];
  const REASON: Record<string, string> = {
    CANCELLED: "Hết hạn giữ hàng 10 phút hoặc IPN VNPay báo thất bại",
  };
  const orders: CmsOrder[] = ST.map((st, i) => {
    const items = [{ name: products[i % 6].name, qty: 1 + (i % 2), price: products[i % 6].price }];
    const ship = 30000;
    return {
      code: `DH${260100 + i * 7}`,
      customer: `Khách hàng ${String.fromCharCode(65 + i)}`,
      phone: `09xx xxx ${pad2(10 + i)}0`,
      items,
      ship,
      payment: "VNPAY",
      txnRef: st === "PENDING_PAYMENT" || st === "CANCELLED" ? "" : `VNP${14000000 + i * 137}`,
      address: `Địa chỉ minh họa số ${i + 1}`,
      status: st,
      created: `2026-10-${pad2(1 + i)}T${pad2(8 + i)}:${pad2(10 + i * 3)}`,
      reason: REASON[st] ?? "",
      total: items.reduce((n, x) => n + x.qty * x.price, 0) + ship,
    };
  });
  // Videos optionally link to the shared tournament data (EV01: current event in the competition mock).
  const videos: CmsVideo[] = (
    [
      ["Chung kết Ne-Waza 2025 — toàn trận", "Full fight", true, true, null],
      ["Highlight giải Jujitsu mở rộng 2026", "Highlight", true, false, "EV01"],
      ["Hướng dẫn luật Duo System", "Hướng dẫn", true, true, null],
      ["Phỏng vấn nhà vô địch", "Phỏng vấn", false, false, "EV01"],
      ["Faceoff chung kết hạng cân 69 kg", "Faceoff", true, false, "EV01"],
      ["Kỹ thuật khóa tay cơ bản", "Hướng dẫn", true, false, null],
    ] as const
  ).map(([title, cat, active, featured, eventId], i) => ({
    id: 801 + i,
    title,
    cat,
    active,
    featured,
    order: i + 1,
    publish: `2026-0${4 + i}-1${i}`,
    created: `2026-0${3 + i}-2${i}`,
    views: 1200 * (i + 1),
    url: `https://www.youtube.com/watch?v=MINHHOA${i}`,
    eventId,
    athleteId: null,
    matchId: null,
  }));
  cms = { admins, roles, products, orders, videos };
  return cms;
}
