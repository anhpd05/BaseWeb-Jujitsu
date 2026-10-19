"use client";

import { useRouter } from "next/navigation";
import { Alert, Badge, Button, Card, EmptyState, PageHeader } from "@/components/ui";
import { EventStatusBadge, NextEventCountdown, posterDate, registrationWindow, useEvents, useWorkspace, type EventSummary } from "@/features/events";
import { useClubEntryCounts } from "@/features/registration";
import { formatDateTime } from "@/lib/format";

/** CLB-03 · Giải đấu: events BTC shows to the club, with registration shortcuts. */
export function CompetitionsView({ unitId }: { unitId: number }) {
  const router = useRouter();
  const { data: all = [] } = useEvents();
  const { data: counts = {} } = useClubEntryCounts(unitId);
  const setEventId = useWorkspace((s) => s.setEventId);
  const events = all.filter((e) => !e.hiddenForClb);
  const active = events.filter((e) => e.status !== "ENDED");
  const done = events.filter((e) => e.status === "ENDED");
  const soon = active.find((e) => registrationWindow(e).closingSoon);
  const soonWindow = soon && registrationWindow(soon);

  const go = (e: EventSummary, path: string) => {
    setEventId(e.id);
    router.push(path);
  };

  const card = (e: EventSummary) => {
    const rw = registrationWindow(e);
    const mine = counts[e.id] ?? 0;
    const canReg = e.status !== "ENDED" && (rw.kind === "open" || rw.kind === "nolimit");
    const d = posterDate(e.startTime);
    return (
      <div key={e.id} className="card" style={{ display: "flex", flexDirection: "column" }}>
        <div className="poster" style={{ minHeight: 120 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- BTC-uploaded poster */}
          {e.posterUrl && <img src={e.posterUrl} alt="" />}
          <span className="k" style={{ fontSize: 80 }}>
            {e.posterWord}
          </span>
          <div className="row" style={{ gap: 6, position: "relative" }}>
            <EventStatusBadge status={e.status} />
            <Badge tone={rw.tone} style={{ background: "var(--paper)" }}>{`ĐK ${rw.label}`}</Badge>
          </div>
          <div>
            <div className="d">{d.day}</div>
            <div className="m">{d.month}</div>
          </div>
        </div>
        <div style={{ padding: "16px 18px", display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
          <div className="mono" style={{ fontSize: 11 }}>
            {e.id}
          </div>
          <div className="ev-name" style={{ fontSize: 22 }}>
            {e.name}
          </div>
          <div className="facts">
            <span>
              <b>Bắt đầu</b> {formatDateTime(e.startTime)}
            </span>
            <span>
              <b>{e.locationName}</b>
            </span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", borderTop: "1px solid var(--line2)", borderBottom: "1px solid var(--line2)" }}>
            <div style={{ padding: "9px 0" }}>
              <div className="lbl">Hạng mục</div>
              <div style={{ fontFamily: "var(--f-display)", fontSize: 19.2, fontWeight: 700 }}>{e.categoryCount}</div>
            </div>
            <div style={{ padding: "9px 0 9px 14px", borderLeft: "1px solid var(--line2)" }}>
              <div className="lbl">Hồ sơ của đơn vị</div>
              <div style={{ fontFamily: "var(--f-display)", fontSize: 19.2, fontWeight: 700 }}>{mine}</div>
            </div>
          </div>
          <div className="fhelp">{rw.text}</div>
          <div className="row" style={{ marginTop: "auto", gap: 8 }}>
            {canReg && (
              <Button variant="primary" icon="plus" onClick={() => go(e, "/clb/register")}>
                Đăng ký VĐV
              </Button>
            )}
            {mine > 0 && (
              <Button variant="ghost" icon="eye" onClick={() => go(e, "/clb/register")}>
                Xem đăng ký
              </Button>
            )}
            {e.schedulePublishedAt && (
              <Button variant="ghost" icon="calendar" onClick={() => go(e, "/clb/clbSchedule")}>
                Xem lịch thi đấu
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <PageHeader tag="GIẢI ĐẤU" eyebrow="Đăng ký" title="Giải đấu" subtitle="Các giải BTC đang hiển thị cho đơn vị. Nút đăng ký chỉ có khi giải đang mở đăng ký." />
      <NextEventCountdown events={events} />
      {soon && soonWindow && (
        <Alert
          tone="warn"
          icon="clock"
          action={
            <Button variant="primary" size="sm" onClick={() => go(soon, "/clb/register")}>
              Đăng ký ngay
            </Button>
          }
        >
          <b>
            {soon.name}
            {" sắp hết hạn đăng ký — "}
            {`Còn ${soonWindow.daysLeft ?? 0} ngày`}.
          </b>
          <div>{soonWindow.text}</div>
        </Alert>
      )}
      {events.length === 0 && (
        <Card>
          <EmptyState title="Chưa có giải">BTC chưa mở giải nào cho đơn vị.</EmptyState>
        </Card>
      )}
      <div className="h2">{"Đang diễn ra & Sắp tới"}</div>
      {active.length === 0 && <div className="fhelp">Không có giải sắp tới.</div>}
      <div className="grid-cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(340px,1fr))" }}>
        {active.map(card)}
      </div>
      <div className="h2">Đã kết thúc</div>
      {done.length === 0 && <div className="fhelp">Chưa có giải đã kết thúc.</div>}
      <div className="grid-cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(340px,1fr))" }}>
        {done.map(card)}
      </div>
    </>
  );
}
