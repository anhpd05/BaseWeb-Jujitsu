import type { IconName } from "@/components/ui";

export type Role = "btc" | "clb" | "headjudge" | "judge" | "admin";

export const ROLE_INFO: Record<Role, { label: string; user: { name: string; initials: string } }> = {
  btc: { label: "Ban tổ chức", user: { name: "Ban tổ chức giải", initials: "BT" } },
  clb: { label: "CLB Jujitsu Hà Nội", user: { name: "CLB Jujitsu Hà Nội", initials: "HN" } },
  headjudge: { label: "Trọng tài chính", user: { name: "Trọng tài chính", initials: "TT" } },
  judge: { label: "Giám định", user: { name: "Giám định", initials: "GĐ" } },
  admin: { label: "Admin CMS (legacy)", user: { name: "Admin CMS", initials: "AD" } },
};

/** First screen after signing in as a role. */
export const homeOf = (role: Role) => ({ btc: "/btc/dash", clb: "/clb/clbDash", headjudge: "/headjudge/tournaments", judge: "/judge/pairing", admin: "/admin/cmsAthletes" })[role];

export type NavItem = { key: string; label: string; icon: IconName; title: string };
export type NavGroup = { group: string; items: NavItem[] };

const item = (key: string, label: string, icon: IconName, title = label): NavItem => ({ key, label, icon, title });

/** Sidebar of each role. `title` is the breadcrumb/page name. */
export const NAV: Record<Role, NavGroup[]> = {
  btc: [
    { group: "Tổng quan", items: [item("dash", "Dashboard", "dashboard")] },
    { group: "Vận động viên", items: [item("approval", "Duyệt đăng ký", "check2"), item("lock", "Khóa danh sách", "lock")] },
    {
      group: "Sắp xếp & Thi đấu",
      items: [
        item("draw", "Sơ đồ thi đấu", "bracket"),
        item("schedule", "Lịch thi đấu", "calendar"),
        item("matches", "Trận đấu", "swords"),
        item("weighList", "Cân võ sĩ", "scale"),
        item("standings", "Kết quả", "trophyNav"),
      ],
    },
    { group: "Trọng tài", items: [item("referees", "Trọng tài của giải", "user"), item("assign", "Phân công", "check2")] },
    {
      group: "Quản trị",
      items: [
        item("events", "Giải đấu", "trophyNav"),
        item("clubs", "CLB & Tài khoản", "users"),
        item("weights", "Hạng cân & ND", "scale", "Hạng cân & Nội dung"),
        item("ann", "Thông báo", "flag"),
        item("sitemap", "Sitemap", "sheet"),
      ],
    },
  ],
  clb: [
    { group: "Tổng quan", items: [item("clbDash", "Dashboard", "dashboard")] },
    { group: "Đăng ký", items: [item("roster", "VĐV của tôi", "users"), item("comp", "Giải đấu", "trophyNav")] },
    {
      group: "Thi đấu",
      items: [item("annClb", "Thông báo", "flag", "Hoạt động & Thông báo"), item("clbDraw", "Bảng đấu", "bracket"), item("clbSchedule", "Lịch thi đấu", "calendar"), item("clbStandings", "Kết quả", "trophyNav")],
    },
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
      group: "Nội dung PRO",
      items: [item("cmsAthletes", "VĐV PRO", "users"), item("cmsLeagues", "Hệ thống giải", "trophyNav"), item("cmsEvents", "Event PRO", "swords"), item("cmsRefs", "Trọng tài", "user", "Trọng tài (catalog)"), item("cmsRank", "Xếp hạng", "medal"), item("cmsVideos", "Video", "monitor")],
    },
    { group: "Thương mại", items: [item("cmsProducts", "Sản phẩm", "sheet"), item("cmsOrders", "Đơn hàng", "file")] },
    {
      group: "Hệ thống",
      items: [item("cmsAdmins", "Tài khoản", "key", "Tài khoản admin"), item("cmsRoles", "Vai trò", "lock", "Vai trò & quyền"), item("cmsDemo", "Dashboard cũ", "dashboard", "Dashboard cũ (demo)"), item("cmsError", "Trang lỗi", "alert"), item("sitemap", "Sitemap", "sheet", "Sitemap & quyết định")],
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
  [/^\/clb\/register$/, "Đăng ký VĐV"],
  [/^\/admin\/cmsAthletes\/[^/]+$/, "Chi tiết VĐV PRO"],
  [/^\/admin\/cmsLeagues\/[^/]+$/, "Chi tiết league"],
  [/^\/admin\/cmsEvents\/[^/]+$/, "Chi tiết event"],
  [/^\/admin\/cmsEvents\/[^/]+\/[^/]+$/, "Chi tiết trận PRO"],
  [/^\/admin\/cmsRefs\/[^/]+$/, "Chi tiết trọng tài"],
  [/^\/admin\/cmsProducts\/[^/]+$/, "Chi tiết sản phẩm"],
  [/^\/admin\/cmsProductNew$/, "Tạo sản phẩm"],
  [/^\/admin\/cmsOrders\/[^/]+$/, "Chi tiết đơn hàng"],
  [/^\/clb\/clbDraw\/[^/]+$/, "Chi tiết bảng đấu"],
];

/** Sub-pages keep their parent highlighted in the sidebar. */
const NAV_PARENT: Record<string, string> = { register: "comp", cmsProductNew: "cmsProducts" };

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
  if (key === "login") return "/login";
  if (key === "bracket") return "/btc/draw";
  const owner: Role = key.startsWith("cms") ? "admin" : ["pairing", "judgeBoard"].includes(key) ? "judge" : role;
  return `/${owner}/${key}`;
}
