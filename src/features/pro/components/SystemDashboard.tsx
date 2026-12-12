"use client";

import Link from "next/link";
import { DaiHoiRibbons } from "@/components/patterns";
import { Alert, Button, Icon, LoadingState, type IconName } from "@/components/ui";
import { useAthletes } from "@/features/competition/athletes";
import { useEvents } from "@/features/competition/events";
import { orderStatus, useOrders } from "@/features/commerce/shop";
import { useAdmins } from "@/features/identity/accounts";
import { useCan } from "@/context/AuthContext";
import { NOW } from "@/lib/clock";
import { DAI_HOI_IMG } from "@/lib/dai-hoi-assets";
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";
import { useProEvents, useRankings } from "../hooks";

type Activity = { at: string; title: string; sub: string; href: string };
type Todo = { tone?: "red"; icon: IconName; title: string; sub: string; href: string };


/** ADM-00 · Tổng quan hệ thống: system-wide numbers, the PRO event in focus, recent activity across services and what needs attention. */
export function SystemDashboard() {
  const events = useEvents();
  // Tắt query không xóa dữ liệu đã cache, nên chặn cả lúc vẽ: quyền bị thu hồi thì số liệu tài khoản không còn hiện.
  const canListAdmins = useCan("ADMINS_LIST");
  const admins = useAdmins({ enabled: canListAdmins });
  const athletes = useAthletes();
  const orders = useOrders();
  const proEvents = useProEvents();
  const rankings = useRankings();

  const sources = [events, athletes, orders, proEvents, rankings, ...(canListAdmins ? [admins] : [])];
  const failed = sources.filter((s) => s.isError);
  // isLoading (không phải isPending): query bị tắt vì thiếu quyền không bao giờ tải nên không được kẹt ở "đang tải".
  // Ô số liệu chưa có dữ liệu (đang tải hoặc lỗi) hiện "—", không hiện số 0 giả.
  const activityLoading = [events, orders, proEvents, ...(canListAdmins ? [admins] : [])].some((s) => s.isLoading);
  const todosLoading = [orders, proEvents, rankings].some((s) => s.isLoading);

  const eventList = events.data ?? [];
  const accounts = canListAdmins ? (admins.data ?? []) : [];
  const orderList = orders.data ?? [];
  const proList = proEvents.data ?? [];
  const tables = rankings.data ?? [];

  // Hero: the PRO event on now, else the next one on the calendar.
  const live = proList.filter((e) => e.status === "LIVE");
  const upcoming = proList.filter((e) => e.status === "UPCOMING").sort((a, b) => (a.start < b.start ? -1 : 1));
  const focus = live[0] ?? upcoming[0];

  // Đơn chờ BTC xử lý: đã thanh toán cần duyệt, và đơn chờ hoàn tiền.
  const ordersToApprove = orderList.filter((o) => o.status === "PAID").length;
  const ordersToRefund = orderList.filter((o) => o.status === "REFUND_PENDING").length;
  const emptyCards = upcoming.filter((e) => e.bouts.length === 0).length;
  const noResult = proList.filter((e) => e.status !== "UPCOMING").reduce((n, e) => n + e.bouts.filter((b) => !b.result).length, 0);
  const unpublished = tables.filter((t) => !t.publishedAt).length;

  const todos: Todo[] = [];
  if (ordersToApprove) todos.push({ tone: "red", icon: "file", title: `${ordersToApprove} đơn hàng đã thanh toán chờ duyệt`, sub: "Mở danh sách đơn hàng", href: "/admin/cmsOrders" });
  if (ordersToRefund) todos.push({ tone: "red", icon: "file", title: `${ordersToRefund} đơn hàng chờ hoàn tiền`, sub: "Chuyển khoản hoàn rồi xác nhận trên đơn", href: "/admin/cmsOrders" });
  if (live.length) todos.push({ icon: "swords", title: `${live.length} event PRO đang diễn ra`, sub: "Ghi kết quả từng trận trên thẻ đấu", href: "/admin/adEvents" });
  if (noResult) todos.push({ icon: "flag", title: `${noResult} trận chưa ghi kết quả`, sub: "Ghi kết quả để cập nhật thành tích võ sĩ", href: "/admin/adEvents" });
  if (emptyCards) todos.push({ icon: "swords", title: `${emptyCards} event sắp tới chưa có trận`, sub: "Xếp trận lên thẻ đấu", href: "/admin/adEvents" });
  if (unpublished) todos.push({ icon: "sort", title: `${unpublished} bảng xếp hạng chưa công khai`, sub: "Kiểm tra điểm rồi công khai bảng", href: "/admin/adRanking" });

  const activity: Activity[] = [
    ...orderList.map((o) => ({ at: o.created, title: `Đơn hàng ${o.code} ${orderStatus(o.status).label.toLowerCase()}`, sub: `${o.customer} · ${o.items.length} sản phẩm`, href: `/admin/cmsOrders/${o.code}` })),
    ...eventList.map((e) => ({ at: e.startTime, title: `${e.name} khai mạc`, sub: `${e.locationName} · ${e.categoryCount} nội dung`, href: "/btc/events" })),
    ...accounts.map((a) => ({ at: a.created_at, title: `Tài khoản ${a.full_name} được tạo`, sub: `Vai trò ${a.role.name}`, href: "/admin/cmsAdmins" })),
    ...proList.map((e) => ({ at: e.start, title: `${e.name} · ${e.bouts.length} trận`, sub: `${e.leagueName} · ${e.venue}`, href: "/admin/adEvents" })),
  ]
    .filter((a) => new Date(a.at).getTime() <= new Date(NOW).getTime())
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .slice(0, 6);

  return (
    <div className="dash">
      <section className="dash-hero" aria-labelledby="adm-title">
        <DaiHoiRibbons className="dash-ribbons" />
        <div className="dash-hero-in">
          <span className="dash-eyebrow">
            {live.length > 0 && <i />}
            {focus ? (live.length ? "Event PRO đang diễn ra" : "Event PRO kế tiếp") : "Quản trị hệ thống"}
          </span>
          <h1 className="dash-title" id="adm-title">
            Tổng quan hệ thống
          </h1>
          {focus ? (
            <>
              <p className="dash-cat">{focus.name}</p>
              <p className="dash-meta">
                <b>{formatDateTime(focus.start)}</b>
                <i />
                {focus.venue}
                <i />
                {focus.bouts.length} trận trên thẻ đấu
              </p>
            </>
          ) : (
            <p className="dash-meta">Số liệu toàn hệ thống: giải phong trào, event PRO, võ sĩ và cửa hàng.</p>
          )}
          <div className="dash-row">
            <Link href="/admin/adEvents" className="dash-ghost">
              <Icon name="swords" />
              Mở danh sách event
            </Link>
          </div>
        </div>
        <figure className="dash-badge">
          {/* eslint-disable-next-line @next/next/no-img-element -- static brand icon (293px PNG), no resize needed */}
          <img {...DAI_HOI_IMG.jujitsu} />
          <figcaption>Jujitsu</figcaption>
        </figure>
      </section>

      <div className="dash-kpis">
        <Link href="/admin/adEvents">
          <b>{proEvents.data ? proList.length : "—"}</b>
          <span>Event PRO</span>
        </Link>
        <Link href="/btc/athletes">
          <b>{athletes.data ? formatNumber(athletes.data.length) : "—"}</b>
          <span>Võ sĩ trong hệ thống</span>
        </Link>
        <Link href="/admin/cmsOrders">
          <b>{orders.data ? orderList.length : "—"}</b>
          <span>Đơn hàng</span>
        </Link>
      </div>

      {failed.length > 0 && (
        <div className="adm-alert">
          <Alert
            tone="err"
            action={
              <Button size="sm" onClick={() => failed.forEach((s) => s.refetch())}>
                Thử lại
              </Button>
            }
          >
            Một số số liệu chưa tải được nên con số bên dưới có thể thiếu.
          </Alert>
        </div>
      )}

      <div className="dash-body">
        <section className="dash-main" aria-labelledby="adm-activity">
          <div className="dash-sh">
            <h2 className="dash-h2" id="adm-activity">
              Hoạt động gần đây
            </h2>
          </div>
          {activityLoading ? (
            <LoadingState />
          ) : activity.length ? (
            activity.map((a) => (
              <Link key={`${a.at}-${a.title}`} href={a.href} className="adm-act">
                <span className="adm-act-t">
                  <b>{formatDate(a.at).slice(0, 5)}</b>
                  {a.at.length > 10 && <small>{formatDateTime(a.at).slice(-5)}</small>}
                </span>
                <span>
                  <b>{a.title}</b>
                  <small>{a.sub}</small>
                </span>
              </Link>
            ))
          ) : (
            <div className="dash-empty">
              <Icon name="calendar" size={28} />
              <b>Chưa có hoạt động nào</b>
              <Link href="/admin/adEvents" className="dash-link">
                Mở danh sách event →
              </Link>
            </div>
          )}
        </section>
        <aside className="dash-side" aria-labelledby="adm-todo">
          <h2 className="dash-h2" id="adm-todo">
            Cần xử lý
          </h2>
          {todosLoading ? (
            <LoadingState />
          ) : todos.length ? (
            todos.map((t) => (
              <Link key={t.title} href={t.href} className={`todo${t.tone === "red" ? " is-red" : ""}`}>
                <span className="todo-i">
                  <Icon name={t.icon} />
                </span>
                <span className="grow">
                  <b>{t.title}</b>
                  <small>{t.sub}</small>
                </span>
                <Icon name="chevron" />
              </Link>
            ))
          ) : (
            <p className="adm-clear">Không có việc nào cần xử lý lúc này.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
