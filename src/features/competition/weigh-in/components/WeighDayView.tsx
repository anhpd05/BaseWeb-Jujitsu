"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Badge, Button, Card, Chips, EmptyState, Gauge, Icon, IconButton, KpiStrip, PageHeader, SearchInput, Segmented, SignatureBand } from "@/components/ui";
import { weekday } from "@/features/competition/schedule";
import { cn } from "@/lib/cn";
import { formatDate, genderLabel, initials, pad2 } from "@/lib/format";
import type { WeighCorner, WeighEntry } from "@/api/competition/weigh-in";
import { useWeighAutosave, useWeighDay } from "../hooks";
import { WeighCommitModal } from "./WeighCommitModal";

type Known = Extract<WeighCorner, { tbd: false }>;
type Row = WeighCorner & { e?: WeighEntry; locked?: boolean };

/** Weigh-in of one day. Layout A = table by category, B = weighing-station cards. Edits autosave. */
export function WeighDayView({ day }: { day: number }) {
  const router = useRouter();
  const { data } = useWeighDay(day);
  const auto = useWeighAutosave(day);
  const [layout, setLayout] = useState<"A" | "B">("A");
  const [q, setQ] = useState("");
  const [st, setSt] = useState<"all" | "pending" | "done" | "fail">("all");
  const [g, setG] = useState<"all" | "M" | "F">("all");
  const [age, setAge] = useState("all");
  const [committing, setCommitting] = useState(false);
  if (!data) return null;

  const { summary: d, corners } = data;
  const s = d.stats;
  const rows: Row[] = corners.map((c) => {
    if (c.tbd) return c;
    const e = auto.entry(c.entryId, c.entry);
    return { ...c, e, locked: e.committed || c.matchFinished || d.committed };
  });
  const query = q.toLowerCase();
  const shown = rows.filter((r) => {
    if (r.tbd) return (!query || r.placeholder.toLowerCase().includes(query)) && st === "all";
    const k = r as Known & Row;
    return (
      (!query || `${k.name} ${k.unit}`.toLowerCase().includes(query)) &&
      (st === "all" || (st === "pending" ? !k.e!.status : st === "done" ? !!k.e!.status : k.e!.status === "FAIL")) &&
      (g === "all" || k.gender === g) &&
      (age === "all" || k.ageGroup === age)
    );
  });
  const groups = new Map<string, Row[]>();
  shown.forEach((r) => groups.set(r.categoryName, [...(groups.get(r.categoryName) ?? []), r]));
  const ages = [...new Set(corners.map((c) => c.ageGroup))];
  const pct = s.total ? Math.round((s.weighed / s.total) * 100) : 0;

  const now = (id: number) => {
    const t = new Date();
    auto.set(id, { time: `${pad2(t.getHours())}:${pad2(t.getMinutes())}` });
  };
  const over = (r: Known & Row) => !!r.e!.kg && !!r.limitKg && parseFloat(r.e!.kg) > r.limitKg;
  const badge = (e: WeighEntry) => (e.status === "PASS" ? <Badge tone="ok">Đạt</Badge> : e.status === "FAIL" ? <Badge tone="red">Rớt cân</Badge> : <Badge>Chưa cân</Badge>);
  const lockText = (r: Known & Row) => (r.matchFinished ? "Trận đã đấu" : "Đã chốt");
  const overText = (r: Known & Row) => `Vượt ${(parseFloat(r.e!.kg) - r.limitKg!).toFixed(1)} kg — chưa tự đánh Rớt`;
  const cornerName = (r: Row) => (r.corner === "red" ? "Đỏ" : "Xanh");

  return (
    <>
      <button type="button" className="back" onClick={() => router.push("/btc/weighList")}>
        <Icon name="back" />
        {" Danh sách ngày cân"}
      </button>
      <PageHeader
        tag="CÂN KÝ"
        eyebrow={`Ngày ${day} · ${weekday(d.date)} ${formatDate(d.date)}`}
        title={`Cân ngày ${day}`}
        subtitle={
          <>
            {d.mats} sàn · {d.matches} trận · <Badge tone="outline">{auto.saving ? "Đang lưu…" : d.savedAt ? `Tự lưu lúc ${d.savedAt}` : "Chưa có thay đổi"}</Badge>
          </>
        }
        actions={
          <>
            <Button variant="ghost" icon="file" disabled title="Nút có trong source nhưng chưa có handler — phạm vi mới">
              In phiếu cân · phạm vi mới
            </Button>
            {d.committed ? (
              <span className="badge b-ink" style={{ fontSize: 12, padding: "8px 12px" }}>
                <Icon name="lockSm" />
                Đã chốt cân
              </span>
            ) : (
              <Button variant="primary" size="lg" icon="lockSm" onClick={() => setCommitting(true)}>
                Chốt cân
              </Button>
            )}
          </>
        }
      />
      <SignatureBand
        kind="gauge"
        visual={<Gauge percent={s.total ? (s.weighed / s.total) * 100 : 0} size={168} />}
        stats={[
          ["Đã cân", `${s.weighed}/${s.total}`],
          ["Đạt", s.passed],
          ["Rớt", s.failed],
          ["Chờ người (TBD)", s.tbd],
        ]}
        caption={`Kim cân ngày ${day} — góc chờ thắng trận nguồn không tính vào tổng`}
      />
      <KpiStrip
        items={[
          { label: "Đã cân", value: s.weighed },
          { label: "Đạt", value: s.passed, tone: "green" },
          { label: "Chưa cân", value: s.pending, tone: "amber" },
          { label: "Rớt cân", value: s.failed, tone: "red" },
          { label: "Tiến độ", value: `${pct}%` },
        ]}
      />
      <div className="row sb">
        <div style={{ minWidth: 360 }}>
          <Segmented
            value={layout}
            onChange={setLayout}
            options={[
              { value: "A", label: "A · Bảng theo hạng cân" },
              { value: "B", label: "B · Trạm cân" },
            ]}
          />
        </div>
        <div style={{ width: "min(300px,100%)" }}>
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên VĐV hoặc đơn vị" />
        </div>
      </div>
      <div className="row" style={{ gap: 14 }}>
        <Chips
          value={st}
          onChange={setSt}
          options={[
            { value: "all", label: "Tất cả" },
            { value: "pending", label: "Chưa cân" },
            { value: "done", label: "Đã cân" },
            { value: "fail", label: "Rớt" },
          ]}
        />
        <Chips
          tone="red"
          value={g}
          onChange={setG}
          options={[
            { value: "all", label: "Cả hai phòng" },
            { value: "M", label: "Phòng cân Nam" },
            { value: "F", label: "Phòng cân Nữ" },
          ]}
        />
      </div>
      <div className="tabs">
        {["all", ...ages].map((a) => (
          <button key={a} type="button" className={cn("tab", a === age && "on")} onClick={() => setAge(a)}>
            {a === "all" ? "Mọi lứa" : a}
          </button>
        ))}
      </div>
      <Alert tone="info">
        Kg vượt hạng chỉ được <b>tô cảnh báo</b>, không tự đánh Rớt. Góc cùng hồ sơ đăng ký trong ngày dùng chung số liệu cân. Trận đã đấu hoặc góc đã chốt chỉ xem.
      </Alert>
      {shown.length === 0 && (
        <Card>
          <EmptyState title="Không có góc phù hợp">Đổi bộ lọc.</EmptyState>
        </Card>
      )}

      {layout === "A" &&
        [...groups].map(([name, list]) => {
          const first = list[0];
          const free = list.filter((r): r is Known & Row => !r.tbd && !r.locked);
          return (
            <Card key={name}>
              <div className="card-h">
                <div className="row">
                  <span className="h3">{name}</span>
                  <span className="tag">{first.limitKg ? `≤ ${first.limitKg} kg` : "Không chia kg"}</span>
                  <span style={{ fontSize: 12, color: "var(--muted)" }}>
                    {list.length} dòng · {list.filter((r) => !r.tbd && r.e?.status).length} đã cân · <b className="c-red">{list.filter((r) => !r.tbd && r.e?.status === "FAIL").length} rớt</b>
                    {list.some((r) => r.locked) && ` · ${list.filter((r) => r.locked).length} khóa`}
                  </span>
                </div>
                <Button variant="ok" size="sm" icon="checkcheck" onClick={() => free.forEach((r) => auto.set(r.entryId, { status: "PASS" }))}>
                  Đạt cho {free.length} dòng chưa khóa
                </Button>
              </div>
              <div className="tw">
                <div style={{ minWidth: 900 }}>
                  {list.map((r, i) =>
                    r.tbd ? (
                      <div key={i} className="wrow tbdrow">
                        <span className={`cn ${r.corner}`} />
                        <div>
                          <b>#{r.bout ?? "?"}</b>
                          <div style={{ fontSize: 11, color: "var(--muted)" }}>
                            {r.roundLabel} · {cornerName(r)}
                          </div>
                        </div>
                        <span className="tbd">{r.placeholder}</span>
                        <span className="fhelp">Chưa có người — không nhập cân</span>
                        <span />
                        <span />
                      </div>
                    ) : (
                      <WeighRow key={i} r={r as Known & Row} cornerName={cornerName(r)} over={over(r as Known & Row)} overText={overText(r as Known & Row)} lockText={lockText(r as Known & Row)} set={auto.set} now={now} badge={badge(r.e!)} />
                    ),
                  )}
                </div>
              </div>
            </Card>
          );
        })}

      {layout === "B" && (
        <div className="grid-cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 10 }}>
          {shown.map((r, i) => (
            <div key={i} className={`card station ${r.corner}`}>
              {r.tbd ? (
                <div className="card-b">
                  <div className="row sb">
                    <b>
                      #{r.bout ?? "?"} · {cornerName(r)}
                    </b>
                    <Badge tone="outline">TBD</Badge>
                  </div>
                  <div className="tbd" style={{ marginTop: 6 }}>
                    {r.placeholder}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--muted)" }}>{r.categoryName}</div>
                </div>
              ) : (
                (() => {
                  const k = r as Known & Row;
                  return (
                    <div className="card-b stack" style={{ gap: 8 }}>
                      <div className="row sb">
                        <div className="who">
                          <div className="av">{initials(k.name)}</div>
                          <div>
                            <div className="n">{k.name}</div>
                            <div className="m">
                              {k.unitShort} · {genderLabel(k.gender)} · {k.ageGroup}
                            </div>
                          </div>
                        </div>
                        {badge(k.e!)}
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--muted)" }}>
                        #{k.bout} · {k.roundLabel} · {k.categoryName} · {k.limitKg ? `≤ ${k.limitKg} kg` : "Không chia kg"}
                      </div>
                      <div className="row" style={{ flexWrap: "nowrap", gap: 6 }}>
                        <input
                          className={cn("inp", over(k) && "err")}
                          style={{ fontFamily: "var(--f-display)", fontSize: 16, height: 44, fontWeight: 700 }}
                          value={k.e!.kg}
                          onChange={(e) => auto.set(k.entryId, { kg: e.target.value })}
                          placeholder="kg"
                          disabled={k.locked}
                        />
                        <Button variant="ok" fill={k.e!.status === "PASS"} style={{ height: 44 }} disabled={k.locked} onClick={() => auto.set(k.entryId, { status: "PASS" })}>
                          Đạt
                        </Button>
                        <Button variant="danger" fill={k.e!.status === "FAIL"} style={{ height: 44 }} disabled={k.locked} onClick={() => auto.set(k.entryId, { status: "FAIL" })}>
                          Rớt
                        </Button>
                      </div>
                      {over(k) && <span className="wchip">{overText(k)}</span>}
                      {k.locked && (
                        <span className="wchip grey">
                          <Icon name="lockSm" />
                          {lockText(k)}
                        </span>
                      )}
                    </div>
                  );
                })()
              )}
            </div>
          ))}
        </div>
      )}
      {committing && <WeighCommitModal day={day} corners={rows.map((r) => (r.tbd ? r : { ...r, entry: r.e! }))} stats={s} onClose={() => setCommitting(false)} />}
    </>
  );
}

function WeighRow({ r, cornerName, over, overText, lockText, set, now, badge }: {
  r: Known & Row;
  cornerName: string;
  over: boolean;
  overText: string;
  lockText: string;
  set: (id: number, patch: Partial<WeighEntry>) => void;
  now: (id: number) => void;
  badge: React.ReactNode;
}) {
  const e = r.e!;
  return (
    <div className="wrow">
      <span className={`cn ${r.corner}`} />
      <div>
        <b>#{r.bout}</b>
        <div style={{ fontSize: 11, color: "var(--muted)" }}>
          {r.roundLabel} · {cornerName}
        </div>
      </div>
      <div className="who">
        <div className="av">{initials(r.name)}</div>
        <div style={{ minWidth: 0 }}>
          <div className="n">{r.name}</div>
          <div className="m">{r.unit}</div>
        </div>
      </div>
      <div className="row" style={{ flexWrap: "nowrap", gap: 4 }}>
        <input className="inp" style={{ width: 84, height: 36 }} type="time" value={e.time} onChange={(ev) => set(r.entryId, { time: ev.target.value })} disabled={r.locked} />
        <Button variant="ghost" size="sm" disabled={r.locked} onClick={() => now(r.entryId)} title="Điền giờ hiện tại">
          Giờ hiện tại
        </Button>
      </div>
      <div className="row" style={{ flexWrap: "nowrap", gap: 4 }}>
        <input
          className={cn("inp", over && "err")}
          style={{ width: 80, height: 36, fontFamily: "var(--f-display)", fontSize: 18, fontWeight: 700 }}
          value={e.kg}
          onChange={(ev) => set(r.entryId, { kg: ev.target.value })}
          placeholder="—"
          disabled={r.locked}
        />
        <span style={{ fontSize: 11, color: "var(--muted)", fontWeight: 700 }}>kg</span>
      </div>
      <div className="row" style={{ flexWrap: "nowrap", gap: 4 }}>
        <Button variant={e.status === "PASS" ? "ok" : "ghost"} fill={e.status === "PASS"} size="sm" disabled={r.locked} onClick={() => set(r.entryId, { status: "PASS" })}>
          Đạt
        </Button>
        <Button variant={e.status === "FAIL" ? "danger" : "ghost"} fill={e.status === "FAIL"} size="sm" disabled={r.locked} onClick={() => set(r.entryId, { status: "FAIL" })}>
          Rớt
        </Button>
        <IconButton icon="x" label="Xóa kết quả cân" size={30} disabled={r.locked} onClick={() => set(r.entryId, { status: null })} />
      </div>
      <div style={{ textAlign: "right" }}>
        {badge}
        {over && (
          <div className="wchip" style={{ marginTop: 3 }}>
            {overText}
          </div>
        )}
        {r.locked && (
          <div className="wchip grey" style={{ marginTop: 3 }}>
            {lockText}
          </div>
        )}
      </div>
    </div>
  );
}
