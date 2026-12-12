"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Icon, LoadingState, Table } from "@/components/ui";
import { getResults } from "@/api/competition/results";
import { STAGES, stageOf, type CategorySummary } from "@/features/competition/categories";
import type { MatchDTO } from "@/features/competition/matches";
import { useRegistrationBreakdown } from "@/features/competition/registration";
import { formatDate, percent as pct } from "@/lib/format";

// Một khối thống kê: tiêu đề, liên kết sang màn chi tiết và nội dung.
function StatCard({ title, href, link, children }: { title: string; href: string; link: string; children: ReactNode }) {
  return (
    <section className="dst-card" aria-label={title}>
      <div className="dst-h">
        <h3>{title}</h3>
        <Link href={href} className="dash-link">
          {link}
          <Icon name="chevron" size={14} />
        </Link>
      </div>
      {children}
    </section>
  );
}

/** Segmented bar: each part grows by its count; zero parts are skipped. */
function Segments({ parts, label }: { parts: { key: string; n: number; color: string }[]; label: string }) {
  const shown = parts.filter((p) => p.n > 0);
  return (
    <div className="dst-seg" role="img" aria-label={label}>
      {shown.length ? shown.map((p) => <i key={p.key} style={{ flexGrow: p.n, background: p.color }} />) : <i className="is-empty" />}
    </div>
  );
}

function Row({ dot, label, value }: { dot?: string; label: ReactNode; value: ReactNode }) {
  return (
    <li className="dst-row">
      {dot && <i style={{ background: dot }} aria-hidden />}
      <span>{label}</span>
      <b>{value}</b>
    </li>
  );
}

// Lỗi tải trong thẻ số liệu: thông báo gọn kèm nút thử lại, không lồng thẻ lỗi cỡ trang vào trong thẻ.
function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <Alert
      tone="err"
      action={
        <Button size="sm" icon="refresh" onClick={onRetry}>
          Thử lại
        </Button>
      }
    >
      Không tải được {what}.
    </Alert>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="dst-empty">{children}</p>;
}

function CategoryProgress({ categories }: { categories: CategorySummary[] }) {
  const stages = categories.map(stageOf);
  // Workflow order: not locked → … → finished, so the bar fills left to right.
  const order = [...STAGES].sort((a, b) => a.step - b.step);
  const parts = order.map((s) => ({ key: s.stage, n: stages.filter((x) => x === s.stage).length, color: s.color, label: s.short }));
  const byDiscipline = [...categories.reduce((m, c) => m.set(c.disciplineName, (m.get(c.disciplineName) ?? 0) + 1), new Map<string, number>())];
  return (
    <StatCard title="Tiến độ nội dung" href="/btc/draw" link="Sơ đồ">
      {categories.length === 0 ? (
        <Empty>Giải chưa có nội dung thi đấu.</Empty>
      ) : (
        <>
          <Segments parts={parts} label={parts.map((p) => `${p.label} ${p.n}`).join(", ")} />
          <ul className="dst-list is-2col">
            {parts.map((p) => (
              <Row key={p.key} dot={p.color} label={p.label} value={p.n} />
            ))}
          </ul>
          <div className="dst-sub">Theo môn</div>
          <ul className="dst-list">
            {byDiscipline.map(([name, n]) => (
              <Row key={name} label={name} value={n} />
            ))}
          </ul>
        </>
      )}
    </StatCard>
  );
}

function MatchProgress({ matches }: { matches: MatchDTO[] }) {
  const done = matches.filter((m) => m.status === "FINISHED").length;
  const live = matches.filter((m) => m.status === "FIGHTING").length;
  const upcoming = matches.filter((m) => m.status === "SCHEDULED" && m.slotId).length;
  const unplaced = matches.filter((m) => m.status === "SCHEDULED" && !m.slotId).length;
  const days = [...matches.reduce((m, x) => (x.day ? m.set(x.day, [...(m.get(x.day) ?? []), x]) : m), new Map<number, MatchDTO[]>())].sort((a, b) => a[0] - b[0]);
  return (
    <StatCard title="Tiến độ trận" href="/btc/matches" link="Trận đấu">
      {matches.length === 0 ? (
        <Empty>Chưa có trận nào. Công khai sơ đồ để tạo trận.</Empty>
      ) : (
        <>
          <div className="dst-big">
            <b>{pct(done, matches.length)}%</b>
            <span>
              {done}/{matches.length} trận đã xong
            </span>
          </div>
          <Segments
            label={`Đã xong ${done}, đang đấu ${live}, còn lại ${matches.length - done - live}`}
            parts={[
              { key: "done", n: done, color: "var(--teal)" },
              { key: "live", n: live, color: "var(--red)" },
              { key: "rest", n: matches.length - done - live, color: "var(--track)" },
            ]}
          />
          <ul className="dst-list is-2col">
            <Row dot="var(--red)" label="Đang đấu" value={live} />
            <Row dot="var(--teal)" label="Đã xong" value={done} />
            <Row dot="var(--track)" label="Sắp tới" value={upcoming} />
            <Row dot="var(--amber)" label="Chưa xếp sàn" value={unplaced} />
          </ul>
          {days.length > 0 && (
            <>
              <div className="dst-sub">Theo ngày</div>
              <ul className="dst-list">
                {days.map(([day, ms]) => (
                  <Row
                    key={day}
                    label={`Ngày ${day}${ms[0].date ? ` · ${formatDate(ms[0].date).slice(0, 5)}` : ""}`}
                    value={`${ms.filter((m) => m.status === "FINISHED").length}/${ms.length}`}
                  />
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </StatCard>
  );
}

function Athletes({ eventId, canSee }: { eventId: string; canSee: boolean }) {
  const { data: b, isError, refetch } = useRegistrationBreakdown(eventId, canSee);
  const total = b ? b.male + b.female : 0;
  const max = b?.topUnits[0]?.athletes ?? 0;
  return (
    <StatCard title="Vận động viên" href="/btc/approval" link="Hồ sơ">
      {!canSee ? (
        <Empty>Tài khoản không có quyền xem hồ sơ đăng ký.</Empty>
      ) : isError ? (
        <LoadError what="hồ sơ đăng ký" onRetry={() => refetch()} />
      ) : !b ? (
        <LoadingState label="Đang tải hồ sơ đăng ký…" />
      ) : total === 0 ? (
        <Empty>Chưa có VĐV nào được duyệt.</Empty>
      ) : (
        <>
          <div className="dst-big">
            <b>{total}</b>
            <span>VĐV đã duyệt</span>
          </div>
          <Segments
            label={`Nam ${b.male}, nữ ${b.female}`}
            parts={[
              { key: "m", n: b.male, color: "var(--brand-blue)" },
              { key: "f", n: b.female, color: "var(--red)" },
            ]}
          />
          <ul className="dst-list is-2col">
            <Row dot="var(--brand-blue)" label="Nam" value={`${b.male} · ${pct(b.male, total)}%`} />
            <Row dot="var(--red)" label="Nữ" value={`${b.female} · ${pct(b.female, total)}%`} />
          </ul>
          <div className="dst-sub">Đơn vị nhiều VĐV nhất</div>
          <ul className="dst-list">
            {b.topUnits.map((u) => (
              <li key={u.id} className="dst-hbar">
                <span title={u.name}>{u.shortName || u.name}</span>
                <span className="dst-track">
                  <i style={{ width: `${pct(u.athletes, max)}%` }} />
                </span>
                <b>{u.athletes}</b>
              </li>
            ))}
          </ul>
        </>
      )}
    </StatCard>
  );
}

function Medals({ eventId }: { eventId: string }) {
  // Cùng key với màn Kết quả nên hai màn dùng chung cache.
  const { data: r, isError, refetch } = useQuery({ queryKey: ["results", eventId], queryFn: () => getResults(eventId), enabled: eventId !== "" });
  const top = r?.tally.slice(0, 5) ?? [];
  return (
    <StatCard title="Bảng huy chương" href="/btc/standings" link="Kết quả">
      {isError ? (
        <LoadError what="kết quả" onRetry={() => refetch()} />
      ) : !r ? (
        <LoadingState label="Đang tải huy chương…" />
      ) : top.length === 0 ? (
        <Empty>Chưa có nội dung nào trao huy chương.</Empty>
      ) : (
        <>
          <div className="dst-big">
            <b>{r.podiums.length}</b>
            <span>/{r.categoryCount} nội dung đã có huy chương</span>
          </div>
          <Table className="dst-medals">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Đơn vị</th>
                <th scope="col">
                  <i className="dst-medal-gold" aria-hidden />
                  <span className="sr-only">Vàng</span>
                </th>
                <th scope="col">
                  <i className="dst-medal-silver" aria-hidden />
                  <span className="sr-only">Bạc</span>
                </th>
                <th scope="col">
                  <i className="dst-medal-bronze" aria-hidden />
                  <span className="sr-only">Đồng</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {top.map((t, i) => (
                <tr key={t.unitId}>
                  <td>{i + 1}</td>
                  <td title={t.name}>{t.shortName || t.name}</td>
                  <td>{t.gold}</td>
                  <td>{t.silver}</td>
                  <td>{t.bronze}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </>
      )}
    </StatCard>
  );
}

/** Thống kê giải dưới dải KPI: bốn khối rộng bằng nhau, tính từ dữ liệu màn đã tải (BE chưa có route tổng quan). */
export function DashStats({ eventId, categories, matches, canSeeRegs }: { eventId: string; categories: CategorySummary[]; matches: MatchDTO[]; canSeeRegs: boolean }) {
  return (
    <section className="dst" aria-labelledby="dash-stats">
      <h2 className="dash-h2" id="dash-stats">
        Thống kê giải
      </h2>
      <div className="dst-grid">
        <CategoryProgress categories={categories} />
        <MatchProgress matches={matches} />
        <Athletes eventId={eventId} canSee={canSeeRegs} />
        <Medals eventId={eventId} />
      </div>
    </section>
  );
}
