"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { queryGate } from "@/components/layout/PageStates";
import { DaiHoiRibbons } from "@/components/patterns";
import { Icon, type IconName } from "@/components/ui";
import { stageOf, useCategories } from "@/features/competition/categories";
import { NoEventState, useCurrentEvent } from "@/features/competition/events";
import { FightRow, kgOf, useMatches, type MatchDTO } from "@/features/competition/matches";
import { useRegistrationSummary } from "@/features/competition/registration";
import { DashStats } from "./DashStats";
import { DAI_HOI_IMG, medalImage } from "@/lib/dai-hoi-assets";
import { formatDate } from "@/lib/format";
import { hasPermission } from "@/lib/permissions";

type Todo = { tone?: "red"; icon: IconName; title: string; sub: string; href: string };

/** BTC-01 · Tổng quan, theme Đại hội X: hero key visual (trận đang đấu hoặc tên giải), 4 KPI, thống kê giải, thẻ đấu trong ngày, việc cần xử lý. */
export function DashboardView() {
  const router = useRouter();
  const { user } = useAuth();
  const current = useCurrentEvent();
  const { event, eventId } = current;
  const catsQ = useCategories(eventId);
  const matchesQ = useMatches(eventId);
  const { data: categories = [] } = catsQ;
  const { data: matches = [] } = matchesQ;
  // Tài khoản không có quyền xem hồ sơ vẫn thấy tổng quan; ô số liệu hồ sơ hiện "—".
  const canSeeRegs = hasPermission(user, "REGISTRATIONS_LIST");
  const { data: s } = useRegistrationSummary(eventId, canSeeRegs);

  // Chờ đủ giải, nội dung, trận rồi mới vẽ: tránh KPI hiện 0 lúc đang tải hoặc mất mạng.
  const gate = queryGate(current, catsQ, matchesQ);
  if (gate) return gate;
  if (!event) return <NoEventState />;

  const real = matches.filter((m) => !m.bye);
  const live = real.filter((m) => m.status === "FIGHTING");
  const played = real.filter((m) => m.status !== "SCHEDULED").length;
  const finished = categories.filter((c) => c.progress === "finished").length;
  const stages = categories.map(stageOf);
  const count = (st: string) => stages.filter((x) => x === st).length;

  // Hero: the fight on now, else the next one on the schedule.
  const byTime = (a: MatchDTO, b: MatchDTO) => (a.day ?? 99) - (b.day ?? 99) || (a.time ?? "99").localeCompare(b.time ?? "99");
  const next = real.filter((m) => m.status === "SCHEDULED" && m.slotId).sort(byTime)[0];
  const hero = live[0] ?? next;

  // "Thẻ đấu hôm nay": the day of the hero fight (or the first scheduled day), live fights first.
  const day = hero?.day ?? real.find((m) => m.day)?.day ?? null;
  const today = real
    .filter((m) => m.day === day && m.slotId)
    .sort((a, b) => Number(b.status === "FIGHTING") - Number(a.status === "FIGHTING") || byTime(a, b))
    .slice(0, 8);

  const todos: Todo[] = [];
  if (s?.pendingEntries)
    todos.push({ tone: "red", icon: "checkcheck", title: `${s.pendingEntries} hồ sơ chờ duyệt`, sub: s.pendingPeople !== s.pendingEntries ? `Gồm ${s.pendingPeople} người` : "Mỗi hồ sơ là một nội dung", href: "/btc/approval" });
  if (count("nolock")) todos.push({ icon: "lock", title: `${count("nolock")} nội dung chưa khóa`, sub: "Cần khóa trước khi tạo sơ đồ", href: "/btc/lock" });
  if (count("locked")) todos.push({ icon: "bracket", title: `${count("locked")} nội dung chưa có sơ đồ`, sub: "Đã khóa danh sách — tạo sơ đồ", href: "/btc/draw" });
  if (count("draft")) todos.push({ icon: "bracket", title: `Công khai ${count("draft")} sơ đồ nháp`, sub: "Bản nháp đã sẵn sàng", href: "/btc/draw" });
  const unplaced = real.filter((m) => m.status === "SCHEDULED" && !m.slotId).length;
  if (unplaced) todos.push({ icon: "calendar", title: `${unplaced} trận chưa xếp sàn`, sub: "Kéo trận vào sàn trên lịch", href: "/btc/schedule" });
  todos.push({ icon: "scale", title: "Cân võ sĩ", sub: "Danh sách cân theo ngày thi đấu", href: "/btc/weighList" });

  return (
    <div className="dash">
      <section className="dash-hero" aria-labelledby="dash-title">
        <DaiHoiRibbons className="dash-ribbons" />
        <div className="dash-hero-in">
          {hero ? (
            <>
              <span className="dash-eyebrow">
                {hero.status === "FIGHTING" && <i />}
                {hero.status === "FIGHTING" ? "Đang đấu" : "Trận kế tiếp"} · {hero.slotName ?? "Chưa xếp sàn"} · {hero.roundLabel}
              </span>
              <h1 className="dash-cat" id="dash-title">
                {hero.categoryName}
              </h1>
              <div className="dash-vs">
                <b className="nm r">{hero.red.name}</b>
                <b className="sc">
                  {hero.status === "SCHEDULED" ? "VS" : (
                    <>
                      {hero.scoreRed}
                      <i>:</i>
                      {hero.scoreBlue}
                    </>
                  )}
                </b>
                <b className="nm b">{hero.blue.name}</b>
              </div>
              <div className="dash-row">
                <span className="dash-clock">{hero.time ?? "--:--"}</span>
                <span className="dash-meta">
                  {hero.status === "FIGHTING" ? "giờ vào sàn" : "giờ dự kiến"} · trận {hero.bout ? `#${hero.bout}` : "—"} · {kgOf(hero.categoryName)}
                </span>
                <Link href={`/lich-thi-dau?eventId=${eventId}`} className="dash-ghost">
                  <Icon name="monitor" />
                  Màn khán giả
                </Link>
              </div>
            </>
          ) : (
            <>
              <span className="dash-eyebrow">Tổng quan giải đấu</span>
              <h1 className="dash-title" id="dash-title">
                {event.name}
              </h1>
              <p className="dash-meta">
                <b>{formatDate(event.startTime)}</b>
                <i />
                {event.locationName}
                <i />
                {event.categoryCount} nội dung
              </p>
            </>
          )}
        </div>
        <figure className="dash-badge">
          {/* eslint-disable-next-line @next/next/no-img-element -- static brand icon (293px PNG), no resize needed */}
          <img {...DAI_HOI_IMG.jujitsu} />
          <figcaption>Jujitsu</figcaption>
        </figure>
      </section>

      <div className="dash-kpis">
        <button type="button" onClick={() => router.push("/btc/approval")}>
          <b>
            {s?.approvedAthletes ?? "—"}
            {s && <small>/{s.athletes}</small>}
          </b>
          <span>VĐV đã duyệt</span>
          <em className={s?.pendingEntries ? "is-warn" : undefined}>
            {!canSeeRegs ? "Không có quyền xem hồ sơ" : !s ? "Đang tải…" : s.pendingEntries ? `${s.pendingEntries} hồ sơ chờ duyệt` : "Không có hồ sơ chờ duyệt"}
          </em>
        </button>
        <button type="button" onClick={() => router.push("/btc/clubs")}>
          <b>{s?.clubs ?? "—"}</b>
          <span>Đơn vị tham gia</span>
          <em>{s ? `${s.totalRegistrations} hồ sơ đăng ký` : "—"}</em>
        </button>
        <button type="button" onClick={() => router.push("/btc/draw")}>
          <b>{categories.length}</b>
          <span>Nội dung thi đấu</span>
          <em>{finished} nội dung có vô địch</em>
          {/* eslint-disable-next-line @next/next/no-img-element -- decorative medal, the label already says it */}
          <img className="dash-medal" {...medalImage(1)} alt="" />
        </button>
        <button type="button" onClick={() => router.push("/btc/matches")}>
          <b>
            {played}
            <small>/{real.length}</small>
          </b>
          <span>Trận đã/đang đấu</span>
          <em className={live.length ? "is-live" : undefined}>{live.length ? `${live.length} trận đang đấu` : `${real.length - played} trận chưa đấu`}</em>
        </button>
      </div>

      <DashStats eventId={eventId} categories={categories} matches={real} canSeeRegs={canSeeRegs} />

      <div className="dash-body">
        <section className="dash-main" aria-labelledby="dash-today">
          <div className="dash-sh">
            <h2 className="dash-h2" id="dash-today">
              Thẻ đấu {day ? `ngày ${day}` : "hôm nay"}
            </h2>
            <Link href="/btc/matches" className="dash-link">
              Tất cả trận →
            </Link>
          </div>
          {today.length ? (
            today.map((m) => <FightRow key={m.id} m={m} />)
          ) : (
            <div className="dash-empty">
              <Icon name="calendar" size={28} />
              <b>Chưa có trận nào được xếp sàn</b>
              <Link href="/btc/schedule" className="dash-link">
                Mở lịch thi đấu →
              </Link>
            </div>
          )}
        </section>
        <aside className="dash-side" aria-labelledby="dash-todo">
          <h2 className="dash-h2" id="dash-todo">
            Cần xử lý
          </h2>
          {todos.map((t) => (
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
          ))}
        </aside>
      </div>
    </div>
  );
}
