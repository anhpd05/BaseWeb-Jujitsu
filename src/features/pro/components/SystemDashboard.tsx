"use client";

import Link from "next/link";
import { Icon, PageHeader, SignatureBand, type IconName } from "@/components/ui";
import { useAthletes } from "@/features/competition/athletes";
import { useEvents } from "@/features/competition/events";
import { useOrders } from "@/features/commerce/shop";
import { useAdmins } from "@/features/identity/accounts";
import { useCan } from "@/context/AuthContext";
import { NOW } from "@/lib/clock";
import { formatDate, formatDateTime } from "@/lib/format";
import { useProEvents } from "../hooks";

type Activity = { at: string; title: string; sub: string; href: string };

const SHORTCUTS: { href: string; label: string; icon: IconName }[] = [
  { href: "/admin/adEvents", label: "Event PRO", icon: "swords" },
  { href: "/admin/adLeague", label: "Hệ thống giải", icon: "trophyNav" },
  { href: "/admin/adFighters", label: "Võ sĩ PRO", icon: "users" },
  { href: "/admin/adReferees", label: "Trọng tài", icon: "user" },
  { href: "/admin/cmsVideos", label: "Video", icon: "monitor" },
  { href: "/admin/cmsProducts", label: "Sản phẩm", icon: "sheet" },
];

const ORDER_LABEL: Record<string, string> = { PENDING_PAYMENT: "chờ thanh toán", PAID: "đã thanh toán", CANCELLED: "đã hủy" };

/** ADM-00 · Tổng quan hệ thống: system-wide numbers, recent activity across services, shortcuts. */
export function SystemDashboard() {
  const { data: events = [] } = useEvents();
  // Tắt query không xóa dữ liệu đã cache, nên chặn cả lúc vẽ: quyền bị thu hồi thì số liệu tài khoản không còn hiện.
  const canListAdmins = useCan("ADMINS_LIST");
  const { data: adminData } = useAdmins({ enabled: canListAdmins });
  const accounts = canListAdmins ? (adminData ?? []) : [];
  const { data: athletes = [] } = useAthletes();
  const { data: orders = [] } = useOrders();
  const { data: proEvents = [] } = useProEvents();

  const month = new Date().toISOString().slice(0, 7);
  const ordersThisMonth = orders.filter((o) => o.created.startsWith(month)).length;

  const activity: Activity[] = [
    ...orders.map((o) => ({ at: o.created, title: `Đơn hàng ${o.code} ${ORDER_LABEL[o.status] ?? o.status}`, sub: `${o.customer} · ${o.items.length} sản phẩm`, href: `/admin/cmsOrders/${o.code}` })),
    ...events.map((e) => ({ at: e.startTime, title: `${e.name} khai mạc`, sub: `${e.locationName} · ${e.categoryCount} nội dung`, href: "/btc/events" })),
    ...accounts.map((a) => ({ at: a.created_at, title: `Tài khoản ${a.full_name} được tạo`, sub: `Vai trò ${a.role.name}`, href: "/admin/cmsAdmins" })),
    ...proEvents.map((e) => ({ at: e.start, title: `${e.name} · ${e.bouts.length} trận`, sub: `${e.leagueName} · ${e.venue}`, href: "/admin/adEvents" })),
  ]
    .filter((a) => new Date(a.at).getTime() <= new Date(NOW).getTime())
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .slice(0, 6);

  return (
    <>
      <PageHeader eyebrow="Admin CMS" title="Tổng quan hệ thống" subtitle="Số liệu toàn hệ thống: giải phong trào, event PRO, tài khoản và cửa hàng." />
      <SignatureBand
        kind="stats"
        stats={[
          ["Giải phong trào", events.length, "ink"],
          ["Event PRO", proEvents.length, "ink"],
          ["Tài khoản", accounts.length, "ink"],
          ["Võ sĩ trong CSDL", athletes.length.toLocaleString("vi-VN"), "ink"],
          [ordersThisMonth ? "Đơn hàng tháng này" : "Đơn hàng", ordersThisMonth || orders.length, "gold"],
        ]}
      />
      <div className="mdv">
        <section className="panel">
          <div className="panel-h">
            <b className="h2">Hoạt động gần đây</b>
          </div>
          {activity.length === 0 && <div className="empty">Chưa có hoạt động.</div>}
          {activity.map((a) => (
            <Link key={`${a.at}-${a.title}`} href={a.href} className="act-row">
              <b>{a.at.length > 10 ? formatDateTime(a.at).slice(-5) : formatDate(a.at).slice(0, 5)}</b>
              <span>
                <span className="t">{a.title}</span>
                <small>
                  {a.sub} · {a.at.length > 10 ? formatDateTime(a.at) : formatDate(a.at)}
                </small>
              </span>
            </Link>
          ))}
        </section>
        <section className="panel">
          <div className="panel-h">
            <b className="h2">Lối tắt</b>
          </div>
          <div className="shortcuts">
            {SHORTCUTS.map((s) => (
              <Link key={s.href} href={s.href}>
                <Icon name={s.icon} size={20} />
                {s.label}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
