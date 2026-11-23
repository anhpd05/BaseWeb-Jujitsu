import type { InternalRole } from "@/types/identity.auth";
import type { IconName } from "@/components/ui";

export type Role = "btc" | "headjudge" | "judge" | "admin";

/** Internal areas that share one internal sign-in and can switch to each other from the sidebar. */
export const INTERNAL_AREAS: Role[] = ["btc", "admin"];

export const ROLE_INFO: Record<Role, { label: string; user: { name: string; initials: string } }> = {
  btc: { label: "Ban tổ chức", user: { name: "Ban tổ chức giải", initials: "BT" } },
  headjudge: { label: "Trọng tài chính", user: { name: "Trọng tài chính", initials: "TT" } },
  judge: { label: "Giám định", user: { name: "Giám định", initials: "GĐ" } },
  admin: { label: "Quản trị hệ thống", user: { name: "Quản trị hệ thống", initials: "QT" } },
};

/**
 * Internal roles (identity) allowed into each area of the web app. `null` = no account: giám định sign in with a PIN
 * at the venue laptop, not through identity.
 */
export const AREA_ROLES: Record<Role, InternalRole[] | null> = {
  btc: ["SUPER_ADMIN", "ADMIN", "STAFF"],
  admin: ["SUPER_ADMIN", "ADMIN"],
  headjudge: ["SUPER_ADMIN", "HEAD_REFEREE"],
  judge: null,
};

// Màn toàn màn hình của trọng tài chính (app/headjudge/(full)): chạy trên TV, máy chiếu, tablet ở sân nên không yêu
// cầu đăng nhập; proxy.ts bỏ qua các đường dẫn này.
export const OPEN_HEADJUDGE_SCREENS = ["display1", "display2", "display3", "observer", "tablet"];

// Trang công khai được đưa vào sitemap.xml và cho Google index (robots.txt).
export const PUBLIC_PAGES = ["/lich-thi-dau", "/bang-dau", "/ket-qua"];

// Domain công khai của web cho sitemap/robots (chỉ đọc ở server lúc build); deploy domain khác thì đặt SITE_URL.
export const SITE_URL = (process.env.SITE_URL ?? "https://anhpddev.com").replace(/\/+$/, "");

// Email tài khoản demo của từng khu trong mock identity (mật khẩu chung: vijj2026); identity thật không dùng.
export const DEMO_ACCOUNT: Partial<Record<Role, string>> = { btc: "btc.admin@vimma.vn", admin: "root@vimma.vn", headjudge: "trongtai.chinh@vimma.vn" };

/** First screen after signing in as a role. */
export const homeOf = (role: Role) => ({ btc: "/btc/dash", headjudge: "/headjudge/tournaments", judge: "/judge/pairing", admin: "/admin/adDash" })[role];

export type NavItem = { key: string; label: string; icon: IconName; title: string };
export type NavGroup = { group: string; items: NavItem[] };

const item = (key: string, label: string, icon: IconName, title = label): NavItem => ({ key, label, icon, title });

/** Sidebar of each role. `title` is the breadcrumb/page name. */
export const NAV: Record<Role, NavGroup[]> = {
  btc: [
    { group: "Tổng quan", items: [item("dash", "Dashboard", "dashboard")] },
    {
      group: "Tổ chức giải",
      items: [
        item("events", "Giải đấu", "trophyNav"),
        item("weights", "Hạng cân & ND", "scale", "Hạng cân & Nội dung"),
        item("clubs", "CLB", "users", "Câu lạc bộ"),
        item("athletes", "Vận động viên", "user", "Vận động viên"),
        item("register", "Nhập đăng ký", "file", "Nhập đăng ký thi đấu"),
        item("approval", "Xác nhận ĐK", "check2", "Xác nhận đăng ký"),
        item("lock", "Khóa danh sách", "lock"),
        item("draw", "Sơ đồ thi đấu", "bracket"),
      ],
    },
    {
      group: "Vận hành thi đấu",
      items: [
        item("schedule", "Lịch thi đấu", "calendar"),
        item("weighList", "Cân võ sĩ", "scale"),
        item("matches", "Trận đấu", "swords"),
        item("refCatalog", "Hồ sơ TT", "key", "Hồ sơ trọng tài"),
        item("referees", "Trọng tài của giải", "user"),
        item("assign", "Phân công", "check2"),
        item("standings", "Kết quả", "trophyNav"),
      ],
    },
    { group: "Tài liệu", items: [item("sitemap", "Sitemap", "sheet")] },
  ],
  headjudge: [
    {
      group: "Vận hành",
      items: [item("tournaments", "Chọn sàn", "calendar", "Chọn giải & sàn"), item("scoreSystem", "Bàn điều khiển", "swords"), item("headJudge", "Giám sát", "eye", "Giám sát trọng tài chính")],
    },
    {
      group: "Màn phụ",
      items: [item("display1", "Trình chiếu 1", "monitor"), item("display2", "Trình chiếu 2", "monitor"), item("display3", "Đồng hồ", "clock"), item("tablet", "Tablet", "clock"), item("observer", "Observer", "eye")],
    },
    { group: "Tài liệu", items: [item("sitemap", "Sitemap", "sheet", "Sitemap & quyết định")] },
  ],
  judge: [],
  admin: [
    {
      group: "Tổng quan",
      items: [
        item("adDash", "Tổng quan hệ thống", "dashboard"),
        item("adLeague", "Hệ thống giải", "trophyNav"),
        item("adReferees", "Trọng tài", "user"),
        item("cmsVideos", "Video", "monitor"),
        item("ann", "Thông báo", "flag"),
      ],
    },
    { group: "PRO", items: [item("adEvents", "Event PRO", "swords"), item("adFighters", "Võ sĩ PRO", "users"), item("adRanking", "Xếp hạng", "sort")] },
    { group: "Cửa hàng", items: [item("cmsProducts", "Sản phẩm", "sheet"), item("cmsOrders", "Đơn hàng", "file")] },
    {
      group: "Hệ thống",
      items: [item("cmsAdmins", "Tài khoản & vai trò", "key", "Tài khoản nội bộ"), item("cmsRoles", "Vai trò", "lock", "Vai trò & quyền"), item("cmsError", "Trang lỗi", "alert"), item("sitemap", "Sitemap", "sheet", "Sitemap & quyết định")],
    },
  ],
};

/** Breadcrumb titles of pages below a nav item. */
const SUB_PAGES: [RegExp, string][] = [
  [/^\/btc\/events\/[^/]+$/, "Tạo/sửa giải"],
  [/^\/btc\/draw\/[^/]+\/config$/, "Cấu hình sơ đồ"],
  [/^\/btc\/draw\/[^/]+\/confirm$/, "Xác nhận bản nháp"],
  [/^\/btc\/draw\/[^/]+$/, "Chi tiết sơ đồ"],
  [/^\/btc\/schedule\/preview$/, "Xem trước màn khán giả"],
  [/^\/btc\/weighList\/\d+$/, "Cân theo ngày"],
  [/^\/btc\/refCatalog\/[^/]+$/, "Chi tiết hồ sơ trọng tài"],
  [/^\/admin\/cmsProducts\/[^/]+$/, "Chi tiết sản phẩm"],
  [/^\/admin\/adReferees\/[^/]+$/, "Hồ sơ trọng tài"],
  [/^\/admin\/cmsProductNew$/, "Tạo sản phẩm"],
  [/^\/admin\/cmsOrders\/[^/]+$/, "Chi tiết đơn hàng"],
];

/** Sub-pages keep their parent highlighted in the sidebar. */
const NAV_PARENT: Record<string, string> = { cmsProductNew: "cmsProducts" };

/** Sidebar key to highlight for a pathname (/btc/draw/x -> "draw"). */
export const activeNavKey = (pathname: string) => {
  const key = pathname.split("/")[2] ?? "";
  return NAV_PARENT[key] ?? key;
};

/** Breadcrumb title for a pathname. */
export function pageTitle(role: Role, pathname: string): string {
  for (const [re, title] of SUB_PAGES) if (re.test(pathname)) return title;
  return findNavItem(role, pathname.split("/")[2] ?? "")?.item.title ?? "";
}

export function findNavItem(role: Role, key: string) {
  for (const g of NAV[role]) {
    const it = g.items.find((i) => i.key === key);
    if (it) return { group: g.group, item: it };
  }
  return null;
}

/** URL of a design screen key for a role (sitemap links, cross-role shortcuts). */
export function screenUrl(role: Role, key: string): string {
  if (key === "pubLich") return "/lich-thi-dau?eventId=EV01";
  if (key === "pubKQ") return "/ket-qua?eventId=EV01";
  if (key === "pubBD") return "/bang-dau?eventId=EV01";
  if (key === "login") return "/login";
  if (key === "bracket") return "/btc/draw";
  const owner: Role = key.startsWith("cms") || key === "ann" ? "admin" : ["pairing", "judgeBoard"].includes(key) ? "judge" : role;
  return `/${owner}/${key}`;
}
