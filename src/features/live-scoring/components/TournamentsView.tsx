"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Badge, Button, Card, CardBody, ConfirmDialog, EmptyState, Icon, PageHeader, Select, useToast } from "@/components/ui";
import { EventStatusBadge, useEvents } from "@/features/events";
import { useDays } from "@/features/matches";
import { TimelineBand } from "@/features/schedule";
import { formatDate, formatDateTime } from "@/lib/format";
import { useMatCards, useProTournaments } from "../hooks";
import { EnterScoreModal } from "./EnterScoreModal";

type Format = "TTTC" | "PRO";

/** HJ-01 · Chọn giải & sàn: pick the event and mat to run. TTTC takes the schedule BTC published; PRO events come from the CMS. */
export function TournamentsView() {
  const router = useRouter();
  const toast = useToast();
  const { data: allEvents = [] } = useEvents();
  const [format, setFormat] = useState<Format>("TTTC");
  const [eventId, setEventId] = useState("EV01");
  const [day, setDay] = useState(1);
  const [ending, setEnding] = useState(false);
  const [entering, setEntering] = useState<string | null>(null);
  const events = allEvents.filter((e) => e.status !== "UPCOMING" || e.id === "EV02");
  const ev = allEvents.find((e) => e.id === eventId);
  const { data: mats = [] } = useMatCards(eventId, day);
  const { data: pro = [] } = useProTournaments();
  const { data: days = [] } = useDays();
  if (!ev) return null;
  const published = !!ev.schedulePublishedAt;

  return (
    <>
      <PageHeader
        tag="GIẢI ĐẤU"
        eyebrow={
          <>
            {"Vận hành · "}
            <EventStatusBadge status={ev.status} />
          </>
        }
        title={ev.name}
        subtitle={`${formatDateTime(ev.startTime)} · ${ev.locationName} · ${ev.locationAddress}`}
        actions={
          <>
            <div style={{ width: 280 }}>
              <Select value={eventId} onChange={(e) => setEventId(e.target.value)} options={events.map((e) => ({ value: e.id, label: e.name }))} />
            </div>
            <Button variant="danger" icon="flagSm" onClick={() => setEnding(true)}>
              Kết thúc giải
            </Button>
          </>
        }
      />
      {format === "TTTC" && published && mats.length > 0 && (
        <TimelineBand
          day={day}
          rows={mats.map((m) => ({ name: m.timeline.name, start: m.timeline.start, n: m.timeline.count, per: m.timeline.pace, done: m.timeline.started }))}
          stats={[
            ["Sàn hoạt động", mats.length],
            ["Trận trong ngày", mats.reduce((n, m) => n + m.total, 0)],
            ["Đang chấm", mats.filter((m) => m.live).length],
          ]}
          caption="Dòng thời gian sàn — vạch đỏ là giờ hiện tại (09:30)"
        />
      )}
      <div className="row sb">
        <div className="seg" style={{ minWidth: 300 }}>
          {(["TTTC", "PRO"] as const).map((k) => (
            <button key={k} type="button" className={format === k ? "on" : ""} onClick={() => setFormat(k)}>
              {k === "TTTC" ? "MMA TTTC" : "MMA PRO"}
            </button>
          ))}
        </div>
        <Badge tone="red-outline">Engine MMA hiện tại — luật Jujitsu chưa chốt</Badge>
      </div>

      {format === "PRO" && (
        <>
          <Alert tone="info">Định dạng PRO: khởi tạo/chia sàn và xếp hàng đợi ngay tại đây (dữ liệu event PRO ở khu CMS).</Alert>
          <Card>
            {pro.map((e) => (
              <div key={e.id} className="lrow">
                <b className="grow">{e.name}</b>
                <span className="tag">{e.league}</span>
                <span style={{ fontSize: 12, color: "var(--muted)" }}>
                  {e.date} · {e.matchCount} trận
                </span>
              </div>
            ))}
          </Card>
        </>
      )}

      {format === "TTTC" && !published && (
        <Card>
          <EmptyState title="BTC chưa công bố lịch">
            Định dạng TTTC chỉ nhận lịch đã chốt từ BTC — không tạo lịch mới tại đây.
            <Button variant="ghost" onClick={() => toast("Lịch do BTC chốt ở màn Lịch thi đấu — đăng nhập vai Ban tổ chức để chốt.")}>
              Hướng dẫn
            </Button>
          </EmptyState>
        </Card>
      )}

      {format === "TTTC" && published && (
        <>
          <div className="tabs">
            {days.map((d) => (
              <button key={d.day} type="button" className={d.day === day ? "tab on" : "tab"} onClick={() => setDay(d.day)}>
                {`Ngày ${d.day} · ${formatDate(d.date)}`}
              </button>
            ))}
          </div>
          <div className="grid-cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(340px,1fr))" }}>
            {mats.map((m) => (
              <div key={m.slotId} className="card matcard">
                <div className="mat-h">
                  <div className="row sb">
                    <span className="nm">{m.name}</span>
                    <span className="mono" style={{ color: "var(--faint)" }}>
                      {m.timeRange}
                    </span>
                  </div>
                  <div className="meta">
                    <span>
                      <b>{m.total}</b> trận
                    </span>
                    <span>
                      <b>{m.done}</b> đã đấu
                    </span>
                    <span>
                      <b>{m.waiting}</b> chờ
                    </span>
                  </div>
                  <div className="prog" style={{ background: "rgba(255,255,255,.12)" }}>
                    <i style={{ width: `${Math.round((m.done / Math.max(1, m.total)) * 100)}%`, background: "var(--red)" }} />
                  </div>
                </div>
                <CardBody className="stack" style={{ gap: 10 }}>
                  <div className="row sb">
                    <span className="lbl">{m.live ? `Đang chấm · Trận #${m.next?.bout}` : m.next ? `Trận kế tiếp · #${m.next.bout}` : "Hết hàng đợi"}</span>
                    {m.live && <Badge tone="live">Đang chấm</Badge>}
                  </div>
                  {!m.next && (
                    <div className="empty" style={{ padding: 12 }}>
                      Hết hàng đợi — sàn đã xong.
                    </div>
                  )}
                  {m.next && (
                    <>
                      <div className="vs">
                        <div className="cnr red">
                          <span className="bar" />
                          <div>
                            <div className="n" style={{ fontWeight: 700 }}>
                              {m.next.red.name}
                            </div>
                            <div className="m">{m.next.red.unit}</div>
                          </div>
                        </div>
                        <span className="vsx">VS</span>
                        <div className="cnr blue">
                          <span className="bar" />
                          <div>
                            <div className="n" style={{ fontWeight: 700 }}>
                              {m.next.blue.name}
                            </div>
                            <div className="m">{m.next.blue.unit}</div>
                          </div>
                        </div>
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--muted)" }}>
                        {m.next.category} · {m.next.round}
                      </div>
                      <Button variant="primary" onClick={() => setEntering(m.next!.id)}>
                        <Icon name="swords" />
                        Vào chấm
                      </Button>
                    </>
                  )}
                </CardBody>
              </div>
            ))}
          </div>
        </>
      )}

      {entering && <EnterScoreModal matchId={entering} onClose={() => setEntering(null)} onEntered={() => router.push("/headjudge/scoreSystem")} />}
      {ending && (
        <ConfirmDialog
          title="Kết thúc giải"
          eyebrow={ev.name}
          danger
          confirmLabel="Kết thúc vận hành"
          body={["Đóng vận hành chấm điểm của giải. Kết quả, điểm đã duyệt và log được giữ nguyên."]}
          onClose={() => setEnding(false)}
          onConfirm={() => {
            setEnding(false);
            toast("Đã kết thúc vận hành giải (mô phỏng).");
          }}
        />
      )}
    </>
  );
}
