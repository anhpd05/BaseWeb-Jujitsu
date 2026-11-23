"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon, type IconName } from "@/components/ui";
import { stageOf, useCategories } from "@/features/competition/categories";
import { useCurrentEvent } from "@/features/competition/events";
import { FightRow, kgOf, useMatches, type MatchDTO } from "@/features/competition/matches";
import { formatDate } from "@/lib/format";
import { getDashboardSummary } from "@/api/competition/dashboard";

type Todo = { tone?: "red"; icon: IconName; title: string; sub: string; href: string };

/** BTC-01 · Tổng quan — VIMMA layout: live-fight hero, KPI strip, today's fight cards and the to-do list. */
export function DashboardView() {
  const router = useRouter();
  const { event, eventId } = useCurrentEvent();
  const { data: categories = [] } = useCategories(eventId);
  const { data: matches = [] } = useMatches(eventId);
  const { data: s } = useQuery({ queryKey: ["dashboard", eventId], queryFn: () => getDashboardSummary(eventId) });

  if (!event || !s) return null;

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
  if (s.pendingEntries)
    todos.push({ tone: "red", icon: "checkcheck", title: `${s.pendingEntries} hồ sơ chờ duyệt`, sub: s.pendingPeople !== s.pendingEntries ? `Gồm ${s.pendingPeople} người` : "Mỗi hồ sơ là một nội dung", href: "/btc/approval" });
  if (count("nolock")) todos.push({ icon: "lock", title: `${count("nolock")} nội dung chưa khóa`, sub: "Cần khóa trước khi tạo sơ đồ", href: "/btc/lock" });
  if (count("locked")) todos.push({ icon: "bracket", title: `${count("locked")} nội dung chưa có sơ đồ`, sub: "Đã khóa danh sách — tạo sơ đồ", href: "/btc/draw" });
  if (count("draft")) todos.push({ icon: "bracket", title: `Công khai ${count("draft")} sơ đồ nháp`, sub: "Bản nháp đã sẵn sàng", href: "/btc/draw" });
  const unplaced = real.filter((m) => m.status === "SCHEDULED" && !m.slotId).length;
  if (unplaced) todos.push({ icon: "calendar", title: `${unplaced} trận chưa xếp sàn`, sub: "Kéo trận vào sàn trên lịch", href: "/btc/schedule" });
  todos.push({ icon: "scale", title: "Cân võ sĩ", sub: "Danh sách cân theo ngày thi đấu", href: "/btc/weighList" });

  return (
    <div className="dash">
      <section className="dash-hero">
        <div className="dash-hero-in">
          {hero ? (
            <>
              <span className="eyebrow">
                {hero.status === "FIGHTING" && <i className="dot-live" style={{ width: 7, height: 7 }} />}
                {hero.status === "FIGHTING" ? "Đang đấu" : "Trận kế tiếp"} · {hero.slotName ?? "Chưa xếp sàn"} · {hero.roundLabel}
              </span>
              <span className="dash-cat">{hero.categoryName}</span>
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
              <div className="row" style={{ gap: 12 }}>
                <span className="dash-clock">{hero.time ?? "--:--"}</span>
                <span style={{ fontSize: 12.5, color: "var(--muted)" }}>
                  {hero.status === "FIGHTING" ? "giờ vào sàn" : "giờ dự kiến"} · trận {hero.bout ? `#${hero.bout}` : "—"} · {kgOf(hero.categoryName)}
                </span>
                <Link href={`/lich-thi-dau?eventId=${eventId}`} className="btn">
                  <Icon name="monitor" />
                  Màn khán giả
                </Link>
              </div>
            </>
          ) : (
            <>
              <span className="eyebrow">Tổng quan giải đấu</span>
              <h1 className="h1">{event.name}</h1>
              <span className="sub">
                {formatDate(event.startTime)} · {event.locationName}
              </span>
            </>
          )}
        </div>
      </section>

      <div className="dash-kpis">
        <button type="button" onClick={() => router.push("/btc/approval")}>
          <b>
            {s.approvedAthletes}/{s.athletes}
          </b>
          <span>VĐV đã duyệt</span>
        </button>
        <button type="button" onClick={() => router.push("/btc/approval")}>
          <b className="c-red">{s.pendingEntries}</b>
          <span>Hồ sơ chờ duyệt</span>
        </button>
        <button type="button" onClick={() => router.push("/btc/matches")}>
          <b>
            {played}/{real.length}
          </b>
          <span>Trận đã/đang đấu</span>
        </button>
        <button type="button" onClick={() => router.push("/btc/draw")}>
          <b className="c-gold">
            {finished}/{categories.length}
          </b>
          <span>Nội dung có vô địch</span>
        </button>
      </div>

      <div className="dash-body">
        <section className="dash-main">
          <div className="dash-sh">
            <b className="h2">Thẻ đấu {day ? `ngày ${day}` : "hôm nay"}</b>
            <Link href="/btc/matches" className="link">
              Tất cả trận →
            </Link>
          </div>
          {today.length ? today.map((m) => <FightRow key={m.id} m={m} />) : <div className="empty">Chưa có trận nào được xếp sàn.</div>}
        </section>
        <aside className="dash-side">
          <b className="h2">Cần xử lý</b>
          {todos.map((t) => (
            <Link key={t.title} href={t.href} className={`todo${t.tone === "red" ? " red" : ""}`}>
              <Icon name={t.icon} />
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
